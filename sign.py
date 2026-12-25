"""امضای APK (طرح v2) با کلید محلی. کلید در key/ می‌ماند و هرگز به گیت‌هاب نمی‌رود.
python sign.py ورودی خروجی"""
import hashlib, pathlib, struct, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
KEY, CERT = HERE / 'key' / 'sabokbar.pem', HERE / 'key' / 'sabokbar.crt'
lp = lambda b: struct.pack('<I', len(b)) + b
run = lambda *a, data=None: subprocess.run(['openssl', *map(str, a)], input=data, capture_output=True, check=True).stdout

apk = pathlib.Path(sys.argv[1]).read_bytes()
eocd = apk.rfind(b'PK\x05\x06')
size, start = struct.unpack('<II', apk[eocd + 12:eocd + 20])
assert start + size == eocd, 'unexpected ZIP layout'
parts = [apk[:start], apk[start:eocd], apk[eocd:]]

chunks = [p[i:i + 2**20] for p in parts for i in range(0, len(p), 2**20)]
digests = b''.join(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest() for c in chunks)
top = hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + digests).digest()

ALG = struct.pack('<I', 0x0103)  # RSA PKCS#1 v1.5 + SHA-256
cert = run('x509', '-in', CERT, '-outform', 'DER')
public = run('pkey', '-in', KEY, '-pubout', '-outform', 'DER')
signed = lp(lp(ALG + lp(top))) + lp(lp(cert)) + lp(b'')
signature = run('dgst', '-sha256', '-sign', KEY, '-binary', data=signed)
signer = lp(signed) + lp(lp(ALG + lp(signature))) + lp(public)
value = lp(lp(signer))
pair = struct.pack('<QI', len(value) + 4, 0x7109871a) + value
total = struct.pack('<Q', len(pair) + 24)
block = total + pair + total + b'APK Sig Block 42'
tail = bytearray(parts[2])
struct.pack_into('<I', tail, 16, start + len(block))
pathlib.Path(sys.argv[2]).write_bytes(parts[0] + block + parts[1] + bytes(tail))
print('signed', sys.argv[2], 'cert sha256', hashlib.sha256(cert).hexdigest())
