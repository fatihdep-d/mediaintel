<?php

namespace App\Services;

use Illuminate\Database\Capsule\Manager as DB;
use PragmaRX\Google2FA\Google2FA;

trait StaffSecurity
{
    private function migrateSessions(): void
    {
        if ($this->get('schema', 1)) {
            return;
        }
        // Pre-migration sessions have no proof of step-up authentication.
        DB::table('sessions')->delete();
        DB::statement("ALTER TABLE sessions ADD COLUMN device TEXT NOT NULL DEFAULT ''");
        DB::statement("ALTER TABLE sessions ADD COLUMN pending TEXT");
        $this->put('schema', 1, ['sessions' => 2]);
    }

    private function enrolled(?array $u): bool
    {
        return !empty($u['secured']) && !empty($u['otp']);
    }

    private function newSession(array $member): string
    {
        $token = bin2hex(random_bytes(32));
        $this->session = hash('sha256', $token);
        $ready = $this->enrolled($member);
        DB::table('sessions')->insert([
            'token' => $this->session, 'actor' => $member['id'],
            'device' => substr($this->input['device'] ?? 'Browser', 0, 80),
            'created' => time(), 'expires' => time() + ($ready ? 28800 : 900),
            'pending' => empty($member['otp']) ? (new Google2FA)->generateSecretKey(32) : null,
        ]);
        $this->changed = true;
        return $token;
    }

    private function devices(): array
    {
        return DB::table('sessions')->where('actor', $this->user['id'])->where('expires', '>', time())
            ->orderByDesc('created')->get()->map(fn ($s) => [
                'id' => hash('sha256', $s->token), 'current' => $this->session === $s->token,
                'device' => $s->device, 'created' => $s->created * 1000, 'expires' => $s->expires * 1000,
            ])->all();
    }

    private function revoke(array $d): array
    {
        $target = $this->text($d, 'device', 64, 1);
        $others = DB::table('sessions')->where('actor', $this->user['id'])->where('token', '!=', $this->session);
        if ($target !== 'others') {
            $token = (clone $others)->pluck('token')->first(fn ($t) => hash_equals(hash('sha256', $t), $target));
            $this->require((bool) $token, 'Sesi tidak ditemukan.', 404);
            $others->where('token', $token);
        }
        $others->delete();
        $this->log('Cabut sesi', $this->user['id']);
        return ['message' => 'Perangkat lain telah dikeluarkan.'];
    }

    private function changePassword(array &$member, array $d): void
    {
        $this->require(!password_verify($this->text($d, 'password', 72, 12), $member['password']), 'Gunakan kata sandi yang berbeda.', 422);
        $member['password'] = $this->password($d);
    }

    private function resetPassword(array $d): array
    {
        $this->limit('recovery', 5);
        $name = strtolower($this->text($d, 'login', 60, 1));
        $member = collect($this->actors)->first(fn ($u) => $u['login'] === $name);
        $key = hash('sha256', $this->text($d, 'recovery', 80, 1));
        $this->require(hash_equals($member['recovery'] ?? str_repeat('0', 64), $key)
            && !empty($member['active']) && $this->enrolled($member)
            && $member['role'] === ($d['role'] ?? ''), 'Periksa data pemulihan dan kode autentikasi.', 401);
        $this->otp($member, $d);
        $this->changePassword($member, $d);
        unset($member['recovery']);
        $this->put('staff', $member['id'], $member);
        DB::table('sessions')->where('actor', $member['id'])->delete();
        $this->log('Pemulihan kata sandi', $member['id']);
        return ['target' => '/'.$member['role'].'/', 'message' => 'Kata sandi diganti. Masuk dengan kode autentikator berikutnya dan buat kode pemulihan baru di Akun.'];
    }

    private function account(array $d, string $action): array
    {
        $u = $this->user;
        $this->limit('account', 10);
        $this->require(password_verify($this->text($d, 'current', 72), $u['password']), 'Kata sandi saat ini salah.');
        $first = !$this->enrolled($u);
        $this->require($first ? $action === 'enable' : in_array($action, ['update','recovery'], true));
        if (empty($u['otp'])) {
            $u['otp'] = DB::table('sessions')->where('token', $this->session)->value('pending');
            $this->require(!empty($u['otp']), 'Masuk kembali untuk menyiapkan autentikator.', 401);
            unset($u['lastOtp']);
        }
        $u['name'] = $this->text($d, 'name', 60, 1);
        $u['bio'] = $this->text($d, 'bio', 250);
        if ($first || !empty($d['password'])) {
            $this->changePassword($u, $d);
        }
        $this->otp($u, $d);
        if (!$first && !empty($d['image'])) {
            $u['avatar'] = $this->saveImage($d, '', true);
        }
        unset($u['pending']);
        $u['secured'] = true;
        $out = ['message' => 'Akun diperbarui. Sesi perangkat lain dicabut.', 'target' => '/ruang/akun/'];
        if ($first || $action === 'recovery') {
            $out['recovery'] = bin2hex(random_bytes(20));
            $u['recovery'] = hash('sha256', $out['recovery']);
        }
        $this->put('staff', $u['id'], $u);
        DB::table('sessions')->where('actor', $u['id'])->delete();
        $out['cookie'] = $this->newSession($u);
        $this->log('Keamanan akun', $u['id']);
        return $out;
    }
}
