<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
class Portal extends Controller
{
 public const IMAGE='nullable|file|mimes:jpeg,png,webp|max:3072|dimensions:max_width=6000,max_height=6000';
 public function __construct(){
    $due=DB::table('stories')->where('status','Terjadwal')->where('published_at','<=',now());
    if($due->exists())$due->update(['status'=>'Terbit','updated_at'=>now()]);
 }
 protected function stories(){
    return DB::table('stories as s')->join('channels as c','c.id','=','s.channel_id')->join('users as u','u.id','=','s.user_id')
      ->select('s.*','u.name as author','c.name as channel');
 }
 protected function published(){return $this->stories()->where('s.status','Terbit');}
 protected function upload(Request $r){
    $f=$r->file('foto');
    $name=bin2hex(random_bytes(20)).'.'.match($f->getMimeType()){'image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp',default=>abort(422)};
    $f->move(storage_path('app/private/photos'),$name);
    return '/foto/'.$name;
 }
 public function photo(string $file){
    $path='/foto/'.$file;
    $staff=auth()->user();
    $valid=$staff?->active;
    $allowed=DB::table('stories')->where('image',$path)->where(function($q)use($staff,$valid){
      $q->where('status','Terbit');
      if($valid)$q->orWhere('user_id',$staff->id);
    })->exists();
    abort_unless($allowed||($valid&&($staff->role==='admin'||DB::table('reports')->where('image',$path)->where('assignee',$staff->id)->exists())),404);
    return response()->file(storage_path('app/private/photos/'.$file));
 }
 public function index(Request $r){
    $q=mb_substr(trim($r->string('q')),0,90);
    $kanal=$r->integer('kanal');
    $saved=$r->has('simpan');
    $home=!$saved&&!$kanal&&!$r->has('q')&&!$r->has('indeks');
    $list=$this->published()->orderByDesc('s.published_at')->orderByDesc('s.id');
    if($kanal)$list->where('channel_id',$kanal);
    if($q!=='')$list->where(fn($b)=>$b->where('title','like',"%$q%")->orWhere('body','like',"%$q%")->orWhere('c.name','like',"%$q%"));
    if($saved)$list->whereIn('s.id',array_map('intval',array_slice(explode(',',$r->string('simpan')),0,100)));
    $lead=$home?(clone $list)->limit(5)->get():collect();
    $items=$list->paginate($home?7:10)->withQueryString();
    $popular=$this->published()->orderByDesc('views')->limit(5)->get();
    return view('index',compact('q','kanal','saved','home','lead','items','popular'));
 }
 public function article(int $id){
    $story=$this->published()->where('s.id',$id)->firstOrFail();
    DB::table('stories')->where('id',$id)->increment('views');
    $comments=DB::table('comments')->where('story_id',$id)->where('approved',1)->latest()->get();
    $popular=$this->published()->where('s.id','!=',$id)->orderByRaw('s.channel_id = ? desc',[$story->channel_id])->orderByDesc('views')->limit(5)->get();
    return view('article',compact('story','comments','popular'));
 }
 public function comment(Request $r,int $id){
    $this->published()->where('s.id',$id)->firstOrFail();
    $data=$r->validate(['name'=>'required|string|max:60','body'=>'required|string|min:3|max:1000']);
    DB::table('comments')->insert($data+['story_id'=>$id,'created_at'=>now(),'updated_at'=>now()]);
    return redirect("/berita/$id#komentar")->with('ok','Komentar terkirim dan menunggu pemeriksaan admin.');
 }
 public function report(Request $r){
    $data=$r->validate(['name'=>'required|string|max:60','location'=>'required|string|max:120','title'=>'required|string|max:150','body'=>'required|string|min:15|max:4000','foto'=>self::IMAGE]);
    unset($data['foto']);
    if($r->hasFile('foto'))$data['image']=$this->upload($r);
    $id=DB::table('reports')->insertGetId($data+['created_at'=>now(),'updated_at'=>now()]);
    return redirect('/lapor')->with('ok',"Laporan LP-$id diterima. Tim redaksi akan memeriksa informasi Anda.");
 }
}
