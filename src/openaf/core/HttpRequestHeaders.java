package openaf.core;

import java.io.BufferedInputStream;
import java.io.IOException;

/** Shared HTTP/1 request head framing for the NanoHTTPD listeners. */
public final class HttpRequestHeaders {
    private HttpRequestHeaders() {}

    public static int limit(double bytes) {
        if (bytes < 1 || bytes > 1048576 || bytes != Math.rint(bytes)) {
            throw new IllegalArgumentException("maxHeaderBytes must be an integer from 1 to 1048576");
        }
        return (int) bytes;
    }

    /** Return the complete head length, zero on idle EOF, -1 on partial EOF or -2 on overflow. */
    public static int read(BufferedInputStream input, byte[] buffer) throws IOException {
        // Keep read-ahead in the stream for the declared body or the next request.
        int used = 0;
        input.mark(buffer.length);
        while (used < buffer.length) {
            int count = input.read(buffer, used, buffer.length - used);
            if (count < 0) return used == 0 ? 0 : -1;

            // Check each new LF once, including delimiters split across reads.
            for (int i = used; i < used + count; i++) {
                // BufferedReader would otherwise treat a lone CR as another line boundary.
                if (i > 0 && buffer[i - 1] == '\r' && buffer[i] != '\n') return -1;
                if (buffer[i] != '\n') continue;
                if ((i >= 3 && buffer[i - 3] == '\r' && buffer[i - 2] == '\n' && buffer[i - 1] == '\r')
                        || (i >= 1 && buffer[i - 1] == '\n')) {
                    if (i + 1 < used + count) {
                        input.reset();
                        input.skipNBytes(i + 1);
                    }
                    return i + 1;
                }
            }
            used += count;
        }
        return -2;
    }
}
