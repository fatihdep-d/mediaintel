<?php

namespace Tests\Feature;

use App\Services\PublicationPage;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_closed_portal_hides_articles_and_seller(): void
    {
        $page = new PublicationPage('https://portal.invalid', [
            'config' => ['online' => false, 'publisher' => 'ca-pub-1234567890123456'],
            'stories' => [['id' => 42, 'author' => 1, 'channel' => 1]],
        ]);
        $this->assertStringContainsString("Disallow: /\n", $page->machine('/robots.txt')[0]);
        $this->assertStringNotContainsString('<loc>', $page->machine('/sitemap.xml')[0]);
        $this->assertStringNotContainsString('pub-', $page->machine('/ads.txt')[0]);
    }
}
