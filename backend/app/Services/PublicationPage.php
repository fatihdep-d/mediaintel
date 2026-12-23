<?php

namespace App\Services;

final class PublicationPage
{
    public const SECTIONS = ['/tentang' => 'Tentang kami', '/kontak' => 'Kontak', '/tim-redaksi' => 'Tim redaksi', '/privasi' => 'Kebijakan privasi', '/koreksi' => 'Hak jawab dan koreksi', '/terpopuler' => 'Berita terpopuler'];

    public function __construct(private string $origin, private array $db) {}

    private function link(array $s): string
    {
        return $this->origin.'/berita/'.$s['id'].'/'.(! empty($s['slug']) ? $s['slug'].'/' : '');
    }

    public function machine(string $path): ?array
    {
        $config = $this->db['config'];
        $online = $config['online'];
        if ($path === '/robots.txt') {
            return ["User-agent: *\n".($online ? "Disallow: /ruang\nDisallow: /admin\nDisallow: /redaksi\nDisallow: /api\nSitemap: {$this->origin}/sitemap.xml\n" : "Disallow: /\n"), 'text/plain'];
        }
        if ($path === '/ads.txt') {
            return [$online && ! empty($config['publisher']) ? 'google.com, '.substr($config['publisher'], 3).", DIRECT, f08c47fec0942fa0\n" : "# Belum ada penjual iklan aktif.\n", 'text/plain'];
        }
        if ($path !== '/sitemap.xml') {
            return null;
        }
        $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        if ($online) {
            $urls = array_map(fn ($p) => $this->origin.$p, ['/', '/?indeks=1', ...array_keys(self::SECTIONS)]);
            foreach ($this->db['stories'] as $s) {
                $urls[] = $this->link($s);
                $urls[] = $this->origin.'/penulis/'.$s['author'];
                $urls[] = $this->origin.'/?kanal='.$s['channel'];
            }
            foreach (array_unique($urls) as $url) {
                $xml .= '<url><loc>'.htmlspecialchars($url, ENT_XML1, 'UTF-8').'</loc></url>';
            }
        }

        return [$xml.'</urlset>', 'application/xml'];
    }

    public function render(string $path, int $id, array $query, bool $private): array
    {
        $db = $this->db;
        $cfg = $db['config'];
        $post = $id ? collect($db['stories'])->firstWhere('id', $id) : null;
        $profile = str_starts_with($path, '/penulis/');
        $author = $profile ? (int) basename($path) : ($post['author'] ?? 0);
        $person = collect($db['users'])->firstWhere('id', $author);
        $kanal = (int) ($query['kanal'] ?? 0);
        $missing = ($id && ! $post) || ($profile && (! $person || ! in_array($author, array_column($db['stories'], 'author'), true))) || (! empty($query['kanal']) && ! isset($db['channels'][$kanal - 1]));
        $index = $cfg['online'] && ! $private && ! $missing && ! array_intersect(['q', 'simpan', 'riwayat', 'tanggal', 'periode', 'page'], array_keys($query));
        $title = match (true) {
            $missing => 'Halaman tidak ditemukan',$private => 'Ruang redaksi',(bool) $post => $post['title'],$profile => $person['name'],
            isset(self::SECTIONS[$path]) => self::SECTIONS[$path],$path === '/lapor' => 'Lapor kejadian',
            $kanal > 0 => $db['channels'][$kanal - 1],isset($query['indeks']) => 'Indeks berita',default => 'Berita Makassar dan Sulawesi Selatan',
        };
        $canonical = $post ? $this->link($post) : $this->origin.$path.($path === '/' ? ($kanal ? '?kanal='.$kanal : (isset($query['indeks']) ? '?indeks=1' : '')) : '');
        $description = mb_substr(trim(preg_replace('/\s+/u', ' ', ($post['seo'] ?? '') ?: ($post['summary'] ?? '') ?: ($post['body'] ?? '') ?: ($person['bio'] ?? '') ?: $title.' · MediaIntelektual, Makassar dan Sulawesi Selatan')), 0, 160);
        $image = $this->origin.(($post['image'] ?? '') ?: ($person['avatar'] ?? '') ?: ($cfg['logo'] ?? '') ?: '/assets/mi.svg');
        $publisher = ['@type' => 'NewsMediaOrganization', 'name' => ($cfg['company'] ?? '') ?: 'MediaIntelektual', 'url' => $this->origin.'/', 'logo' => $this->origin.(($cfg['logo'] ?? '') ?: '/assets/mi.svg'), 'sameAs' => array_values(array_filter($cfg['social'] ?? []))];
        $schema = ['@context' => 'https://schema.org', 'inLanguage' => 'id-ID'];
        if ($post) {
            $schema += ['@type' => 'NewsArticle', 'headline' => $title, 'description' => $description, 'image' => [$image], 'publisher' => $publisher,
                'datePublished' => date(DATE_ATOM, (int) ($post['time'] / 1000)), 'dateModified' => date(DATE_ATOM, (int) (max($post['time'], $post['updated'] ?? 0) / 1000)),
                'author' => ['@type' => 'Person', 'name' => $person['name'] ?? 'Redaksi', 'url' => $this->origin.'/penulis/'.$author],
                'mainEntityOfPage' => $canonical, 'articleSection' => $db['channels'][$post['channel'] - 1]];
        } elseif ($profile) {
            $schema += ['@type' => 'ProfilePage', 'mainEntity' => ['@type' => 'Person', 'name' => $title, 'url' => $canonical, 'description' => $description]];
        } else {
            $schema += ['@type' => $path === '/' && ! $query ? 'WebSite' : 'CollectionPage', 'name' => $title, 'url' => $canonical, 'publisher' => $publisher];
        }

        $json = fn ($data) => json_encode($data, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
        $head = '<title>'.e($title).' · MediaIntelektual</title><link rel="canonical" href="'.e($canonical).'">';
        $meta = ['description' => $description, 'og:title' => $title, 'og:description' => $description, 'og:type' => $post ? 'article' : 'website', 'og:site_name' => 'MediaIntelektual', 'og:image' => $image, 'og:url' => $canonical, 'og:locale' => 'id_ID', 'twitter:card' => 'summary_large_image', 'twitter:description' => $description, 'twitter:title' => $title, 'twitter:image' => $image];
        if ($path === '/' && $cfg['online']) {
            if (! empty($cfg['verification'])) {
                $meta['google-site-verification'] = $cfg['verification'];
            }
            if (! empty($cfg['publisher'])) {
                $meta['google-adsense-account'] = $cfg['publisher'];
            }
        }
        foreach ($meta as $name => $value) {
            $head .= '<meta '.(str_starts_with($name, 'og:') ? 'property' : 'name').'="'.$name.'" content="'.e($value).'">';
        }
        if (! $private && ! $missing) {
            $head .= '<script type="application/ld+json">'.$json($schema).'</script>';
        }
        $head .= '<script type="application/json" id="edition">'.$json($db).'</script>';
        $fallback = '<h1>'.e($title).'</h1>';
        if ($post) {
            $fallback .= '<article>'.nl2br(e($post['body'])).'</article>';
        } elseif (! $private) {
            foreach (array_slice($db['stories'], 0, 35) as $s) {
                $fallback .= '<p><a href="'.e($this->link($s)).'">'.e($s['title']).'</a></p>';
            }
        }
        $html = strtr(file_get_contents(resource_path('portal/head.html')), [
            'noindex,nofollow' => $index ? 'index,follow' : 'noindex,nofollow',
            '/assets/mi.svg?v=2' => e(($cfg['favicon'] ?? '') ?: '/assets/mi.svg?v=2'),
            '<title>MediaIntelektual</title>' => $head,
            '<noscript></noscript>' => '<noscript>'.$fallback.'</noscript>',
        ]);
        $google = $cfg['online'] && ! $private && (! empty($cfg['ga']) || ! empty($cfg['publisher']));
        $scripts = $google ? ' https://www.googletagmanager.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com' : '';
        $connect = $google ? ' https://*.google-analytics.com https://*.analytics.google.com' : '';
        $img = $google ? ' https:' : '';
        $policy = "default-src 'self'; script-src 'self'$scripts; img-src 'self' data: blob:$img; connect-src 'self'$scripts$connect; style-src 'self' 'unsafe-inline'; frame-src 'self'$scripts; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

        return [$html, $missing ? 404 : 200, ['Content-Security-Policy' => $policy, 'X-Robots-Tag' => $index ? 'index, follow' : 'noindex, nofollow']];
    }
}
