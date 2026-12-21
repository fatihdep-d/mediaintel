<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {
  Schema::table('users',function(Blueprint $t){
    $t->string('username')->unique(); $t->string('role');$t->boolean('active')->default(true);
  });
  Schema::create('settings',function(Blueprint $t){$t->string('name')->primary();$t->text('value');});
  Schema::create('channels',function(Blueprint $t){$t->id();$t->string('name')->unique();});
  Schema::create('stories',function(Blueprint $t){
    $t->id();$t->foreignId('user_id')->constrained();$t->foreignId('channel_id')->constrained();
    $t->string('title');$t->text('body');$t->string('image');$t->string('status')->index();$t->text('note')->nullable();
    $t->dateTime('published_at')->nullable();$t->integer('views')->default(0);$t->timestamps();
  });
  Schema::create('comments',function(Blueprint $t){
    $t->id();$t->foreignId('story_id')->constrained()->cascadeOnDelete();$t->string('name');$t->text('body');$t->boolean('approved')->default(false);$t->timestamps();
  });
  Schema::create('reports',function(Blueprint $t){
    $t->id();$t->string('name');$t->string('location');$t->string('title');$t->text('body');$t->string('image')->nullable();
    $t->string('status')->default('Baru');$t->foreignId('assignee')->nullable()->references('id')->on('users');$t->timestamps();
  });
 }
 public function down():void {
    foreach(['reports','comments','stories','channels','settings'] as $name)Schema::dropIfExists($name);
    Schema::table('users',fn($t)=>$t->dropColumn(['username','role','active']));
 }
};
