// Run locally once. Only salted hashes are copied into the private function bundle.
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
fs.mkdirSync(".runtime", { recursive: true });
const path = ".runtime/first.json";
if (fs.existsSync(path)) throw Error("Bootstrap already exists");
const credentials = ["admin", "redaksi"].map((role) => ({
  role,
  password: randomBytes(21).toString("base64url"),
}));
const first = Object.fromEntries(
  credentials.map(({ role, password }) => [
    role,
    execFileSync(
      "php",
      [
        "-r",
        "echo password_hash(stream_get_contents(STDIN),PASSWORD_BCRYPT,['cost'=>12]);",
      ],
      { input: password, encoding: "utf8" },
    ),
  ]),
);
fs.writeFileSync(
  ".runtime/akses-awal.txt",
  credentials
    .map((r) => "/" + r.role + "/  ·  " + r.role + "  ·  " + r.password)
    .join("\n") +
    "\n\nUrutan kolom adalah halaman, nama pengguna dan kata sandi awal. Ganti kata sandi melalui Akun setelah masuk dan aktifkan autentikasi dua langkah. Simpan secara privat. Jangan bagikan berkas ini.\n",
  { flag: "wx", mode: 0o600 },
);
fs.writeFileSync(path, JSON.stringify(first), { flag: "wx", mode: 0o600 });
