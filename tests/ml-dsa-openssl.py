"""Cross-check compact JWS signatures with an ML-DSA-capable OpenSSL."""
import base64
from pathlib import Path
import subprocess
import sys
import tempfile


def check(jar, algorithm, directory):
    def run(*args):
        return subprocess.check_output(args, cwd=directory).decode().strip()

    def openaf(code):
        setup = ('ow.loadServer(); ow.loadJava(); var c=new ow.java.cipher(), '
                 'jwt=ow.server.jwt, id="' + algorithm + '"; ')
        return run("java", "-jar", jar, "-c", setup + code)

    # OpenSSL generates the PEM key pair and checks OpenAF's JWS signing input.
    run("openssl", "genpkey", "-algorithm", algorithm, "-out", "key.pem")
    run("openssl", "pkey", "-in", "key.pem", "-pubout", "-out", "pub.pem")
    token = openaf('print(jwt.sign(c.readKey4File("key.pem", true, id), {subject:"interop"}))')
    data, signature = token.rsplit(".", 1)
    (directory / "data").write_bytes(data.encode("ascii"))
    (directory / "sig").write_bytes(base64.urlsafe_b64decode(signature + "==="))
    run("openssl", "pkeyutl", "-verify", "-pubin", "-inkey", "pub.pem",
        "-rawin", "-in", "data", "-sigfile", "sig")

    # Sign the same protected header and payload independently.
    run("openssl", "pkeyutl", "-sign", "-inkey", "key.pem", "-rawin", "-in", "data", "-out", "sig")
    signature = base64.urlsafe_b64encode((directory / "sig").read_bytes()).decode().rstrip("=")
    (directory / "signed").write_text(data + "." + signature)
    result = openaf('print(jwt.verify(c.readKey4File("pub.pem", false, id), io.readFileString("signed")).claims.sub)')
    if result != "interop":
        raise RuntimeError(algorithm + " verification failed")
    print(algorithm, "passed in both directions")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as work:
        for alg in ("ML-DSA-44", "ML-DSA-65", "ML-DSA-87"):
            check(Path(sys.argv[1]).resolve(), alg, Path(work))
