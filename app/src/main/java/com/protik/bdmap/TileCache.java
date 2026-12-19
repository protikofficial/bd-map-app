package com.protik.bdmap;

import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;

/**
 * On-disk cache for map data (tiles, styles, fonts, imagery, boundaries).
 * Everything the map downloads is kept, so previously seen areas work offline,
 * and whole regions can be pre-downloaded with {@link #prefetch}.
 */
public class TileCache {
    public interface Progress { void onProgress(int done, int total, long bytes, boolean finished); }

    private static final Set<String> HOSTS = new HashSet<>(Arrays.asList(
            "tiles.openfreemap.org", "server.arcgisonline.com", "s3.amazonaws.com",
            "media.githubusercontent.com", "bn.wikipedia.org", "en.wikipedia.org", "upload.wikimedia.org", "commons.wikimedia.org", "www.wikidata.org"));
    private static final Pattern TILE = Pattern.compile(".*/\\d+/\\d+/\\d+(\\.\\w+)?$");
    private static final Pattern STATIC = Pattern.compile(".*\\.(pbf|png|jpg|jpeg|webp|geojson|woff2?)$");

    private final File dir;
    private final long maxBytes;
    private final ExecutorService pool = Executors.newFixedThreadPool(6);
    private final AtomicBoolean cancel = new AtomicBoolean(false);

    public TileCache(File dir, long maxBytes) {
        this.dir = dir;
        this.maxBytes = maxBytes;
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        new Thread(this::prune, "cache-prune").start();
    }

    public static boolean handles(Uri u) {
        return "https".equals(u.getScheme()) && HOSTS.contains(u.getHost());
    }

    private static String key(String url) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-1").digest(url.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return Integer.toHexString(url.hashCode());
        }
    }

    private File data(String k) { return new File(dir, k.substring(0, 2) + "/" + k); }
    private File meta(String k) { return new File(dir, k.substring(0, 2) + "/" + k + ".m"); }

    private static Map<String, String> cors() {
        Map<String, String> h = new HashMap<>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Cache-Control", "no-store");
        return h;
    }

    private boolean cacheFirst(Uri u) {
        String p = u.getPath() == null ? "" : u.getPath();
        return TILE.matcher(p).matches() || STATIC.matcher(p).matches();
    }

    /** Called from WebViewClient.shouldInterceptRequest (background thread). */
    public WebResourceResponse handle(Uri uri) {
        String url = uri.toString();
        String k = key(url);
        File f = data(k);
        boolean first = cacheFirst(uri);
        if (first && f.exists()) {
            WebResourceResponse r = fromDisk(k);
            if (r != null) return r;
        }
        try {
            byte[] body = download(url, k);
            if (body != null) {
                return respond(mimeOf(k, url), body, 200);
            }
        } catch (HttpStatus s) {
            WebResourceResponse r = f.exists() ? fromDisk(k) : null;
            if (r != null) return r;
            return new WebResourceResponse("text/plain", "utf-8", s.code, "Error", cors(), new ByteArrayInputStream(new byte[0]));
        } catch (Exception e) {
            // offline / timeout -> fall back to whatever we have
        }
        WebResourceResponse r = f.exists() ? fromDisk(k) : null;
        if (r != null) return r;
        return new WebResourceResponse("text/plain", "utf-8", 504, "Offline", cors(), new ByteArrayInputStream(new byte[0]));
    }

    private static class HttpStatus extends Exception { final int code; HttpStatus(int c) { code = c; } }

    private byte[] download(String url, String k) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(20000);
        c.setRequestProperty("User-Agent", "WorldMapApp/2.0 (Android; contact: github.com/protikofficial/bd-map-app)");
        int code = c.getResponseCode();
        if (code != 200) { c.disconnect(); throw new HttpStatus(code); }
        InputStream in = c.getInputStream();
        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream(32 * 1024);
        byte[] buf = new byte[16 * 1024];
        int n;
        while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
        in.close();
        String mime = c.getContentType();
        c.disconnect();
        byte[] body = bos.toByteArray();
        File df = data(k);
        //noinspection ResultOfMethodCallIgnored
        df.getParentFile().mkdirs();
        File tmp = new File(df.getPath() + ".t" + Thread.currentThread().getId());
        try (OutputStream o = new FileOutputStream(tmp)) { o.write(body); }
        //noinspection ResultOfMethodCallIgnored
        tmp.renameTo(df);
        try (OutputStream o = new FileOutputStream(meta(k))) { o.write((mime == null ? "" : mime).getBytes("UTF-8")); }
        return body;
    }

    private String mimeOf(String k, String url) {
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(meta(k)), "UTF-8"))) {
            String m = r.readLine();
            if (m != null && !m.isEmpty()) return m.split(";")[0].trim();
        } catch (Exception ignored) { }
        if (url.contains(".pbf")) return "application/x-protobuf";
        if (url.contains(".png")) return "image/png";
        if (url.contains(".json") || url.contains("geojson")) return "application/json";
        return "application/octet-stream";
    }

    private WebResourceResponse fromDisk(String k) {
        try {
            File f = data(k);
            //noinspection ResultOfMethodCallIgnored
            f.setLastModified(System.currentTimeMillis());
            return new WebResourceResponse(mimeOf(k, ""), null, 200, "OK", cors(), new FileInputStream(f));
        } catch (Exception e) {
            return null;
        }
    }

    private WebResourceResponse respond(String mime, byte[] body, int code) {
        return new WebResourceResponse(mime, null, code, "OK", cors(), new ByteArrayInputStream(body));
    }

    /* ------------------------------------------------------------ bulk download */
    public void prefetch(final List<String> urls, final Progress cb) {
        cancel.set(false);
        final AtomicInteger done = new AtomicInteger();
        final AtomicLong bytes = new AtomicLong();
        final int total = urls.size();
        final long[] last = {0};
        final Object lock = new Object();
        for (final String u : urls) {
            pool.execute(() -> {
                if (cancel.get()) return;
                try {
                    String k = key(u);
                    if (!data(k).exists()) {
                        byte[] b = download(u, k);
                        if (b != null) bytes.addAndGet(b.length);
                    }
                } catch (Exception ignored) { }
                int d = done.incrementAndGet();
                boolean fin = d >= total || cancel.get();
                long now = System.currentTimeMillis();
                synchronized (lock) {
                    if (fin || now - last[0] > 400) { last[0] = now; cb.onProgress(d, total, bytes.get(), fin); }
                }
            });
        }
    }

    public void cancelPrefetch() { cancel.set(true); }

    /* ------------------------------------------------------------ housekeeping */
    public long size() { return sizeOf(dir); }

    private long sizeOf(File f) {
        if (f.isFile()) return f.length();
        long s = 0;
        File[] l = f.listFiles();
        if (l != null) for (File c : l) s += sizeOf(c);
        return s;
    }

    public void clear() { delete(dir); //noinspection ResultOfMethodCallIgnored
        dir.mkdirs(); }

    private void delete(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File c : l) delete(c);
        if (f != dir) //noinspection ResultOfMethodCallIgnored
            f.delete();
    }

    private void prune() {
        try {
            long total = size();
            if (total <= maxBytes) return;
            java.util.ArrayList<File> all = new java.util.ArrayList<>();
            collect(dir, all);
            Collections.sort(all, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
            for (File f : all) {
                if (total <= maxBytes * 0.85) break;
                total -= f.length();
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        } catch (Exception ignored) { }
    }

    private void collect(File f, List<File> out) {
        File[] l = f.listFiles();
        if (l == null) return;
        for (File c : l) { if (c.isDirectory()) collect(c, out); else if (!c.getName().endsWith(".m")) out.add(c); }
    }
}
