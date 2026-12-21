<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{DB,Auth,RateLimiter,Hash};
use Illuminate\Support\Str;
use App\Models\User;
class Desk extends Portal
{
 private function admin(){abort_unless(auth()->user()->role==='admin',403);}
 private function own($id){
    $s=DB::table('stories')->find($id)??abort(404);
    abort_unless(auth()->user()->role==='admin'||$s->user_id===auth()->id(),403);
    return $s;
 }
 public function login(Request $r,string $code){
    abort_unless(hash_equals((string)DB::table('settings')->where('name','access')->value('value'),hash('sha256',$code)),404);
    if(Auth::check()&&Auth::user()->active)return redirect('/ruang');
    if($r->isMethod('get'))return view('login');
    $key='login:'.$r->ip();
    if(RateLimiter::tooManyAttempts($key,5))return response()->view('login',['warning'=>'Terlalu banyak percobaan. Tunggu '.RateLimiter::availableIn($key).' detik.'],429);
    $data=$r->validate(['username'=>'required|string|max:60','password'=>'required|string|max:120']);
    if(Auth::attempt($data+['active'=>1])){
        RateLimiter::clear($key);
        $r->session()->regenerate();
        return redirect('/ruang');
    }
    RateLimiter::hit($key,60);
    return response()->view('login',['warning'=>'Nama pengguna atau kata sandi salah.'],422);
 }
 public function logout(Request $r){
    Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
    return redirect('/');
 }
 public function home(Request $r,string $page='ringkasan'){
    $admin=Auth::user()->role==='admin';
    $menu=['ringkasan'=>['layout-dashboard','Dashboard'],'berita'=>['newspaper','Berita'],'laporan'=>['megaphone','Laporan warga']];
    if($admin)$menu+=['tinjauan'=>['file-text','Tinjauan'],'komentar'=>['message-square','Komentar'],'kanal'=>['tags','Kanal'],'tim'=>['users','Tim redaksi'],'pengaturan'=>['settings','Pengaturan']];
    if(!isset($menu[$page]))abort(in_array($page,['tinjauan','komentar','kanal','tim','pengaturan'])?403:404);
    $scope=$this->stories()->when(!$admin,fn($q)=>$q->where('s.user_id',Auth::id()));
    $stats=(clone $scope)->select('s.status',DB::raw('count(*) as total'))->groupBy('s.status')->pluck('total','status');
    $views=(clone $scope)->sum('views');
    $filter=$page==='tinjauan'?'Tinjauan':$r->string('status')->toString();
    $rows=$scope->when($filter,fn($q)=>$q->where('status',$filter))->when($r->filled('q'),fn($q)=>$q->where('title','like','%'.$r->string('q').'%'))->latest('s.updated_at')->get();
    $reports=DB::table('reports')->when(!$admin,fn($q)=>$q->where('assignee',Auth::id()))->latest()->get();
    $team=$admin?User::all():collect();
    $comments=$admin?DB::table('comments as m')->join('stories as s','m.story_id','=','s.id')->select('m.*','s.title')->latest('m.created_at')->get():collect();
    return view('desk',compact('admin','menu','page','stats','views','filter','rows','team','comments','reports'));
 }
 public function edit(Request $r,$id=null){
    $s=$id?$this->own($id):null;
    $report=null;
    if($r->filled('laporan')){
       $report=DB::table('reports')->find($r->integer('laporan'))??abort(404);
       abort_unless(Auth::user()->role==='admin'||$report->assignee===Auth::id(),403);
    }
    return view('edit',['s'=>$s,'admin'=>Auth::user()->role==='admin','report'=>$report]);
 }
 public function save(Request $r,$id=null){
    $s=$id?$this->own($id):null;
    $admin=Auth::user()->role==='admin';
    $a=$r->validate(['title'=>'required|string|max:190','channel_id'=>'required|integer|exists:channels,id','body'=>'required|string|min:30|max:40000','foto'=>self::IMAGE,'status'=>'required|in:Draf,Tinjauan,Terbit,Terjadwal','when'=>'exclude_unless:status,Terjadwal|required|date_format:Y-m-d\TH:i|after:now']);
    if(!$admin)abort_unless(in_array($a['status'],['Draf','Tinjauan'])&&(!$s||in_array($s->status,['Draf','Revisi'])),403);
    $a['published_at']=match($a['status']){'Terbit'=>now(),'Terjadwal'=>\Carbon\Carbon::parse($a['when']),default=>null};
    unset($a['when'],$a['foto']);
    $a['image']=$r->hasFile('foto')?$this->upload($r):($s->image??'/assets/office.jpg');
    $a['updated_at']=now();$a['note']=null;
    if($s){
       $query=DB::table('stories')->where('id',$id);
       if(!$admin)$query->whereIn('status',['Draf','Revisi']);
       abort_unless($query->update($a),409);
    }else DB::table('stories')->insert($a+['created_at'=>now(),'user_id'=>Auth::id()]);
    return redirect('/ruang/berita')->with('ok','Berita disimpan dengan status '.$a['status'].'.');
 }
 public function status(Request $r,$id){
    $this->admin();
    $s=$this->own($id);
    $v=$r->validate(['status'=>'required|in:Terbit,Revisi,Arsip,Hapus,Draf','note'=>'required_if:status,Revisi|nullable|string|max:600']);
    $next=$v['status'];
    $allowed=match($s->status){'Tinjauan'=>['Revisi','Terbit','Arsip'],'Arsip'=>['Hapus','Draf'],'Terjadwal'=>['Terbit','Arsip'],default=>['Arsip']};
    abort_unless(in_array($next,$allowed),409);
    $q=DB::table('stories')->where('id',$id)->where('status',$s->status);
    $changed=$next==='Hapus'?$q->delete():$q->update(['status'=>$next,'note'=>$v['note']??null,'updated_at'=>now(),'published_at'=>$next==='Terbit'?now():null]);
    abort_unless($changed,409);
    return redirect('/ruang/berita')->with('ok',$next==='Hapus'?'Berita dihapus.':"Status berita diperbarui menjadi $next.");
 }
 public function assign(Request $r,$id){
    $this->admin();
    $v=$r->validate(['status'=>'required|in:Diperiksa,Ditugaskan,Selesai,Ditolak','assignee'=>'required_if:status,Ditugaskan|nullable|integer|exists:users,id']);
    if(isset($v['assignee']))abort_unless(User::where('active',1)->where('role','redaksi')->find($v['assignee']),422);
    DB::table('reports')->where('id',$id)->update($v+['updated_at'=>now()]);
    return redirect('/ruang/laporan')->with('ok','Laporan diperbarui.');
 }
 public function moderate(Request $r,$id){
    $this->admin();
    $q=DB::table('comments')->where('id',$id);
    $r->boolean('delete')?$q->delete():$q->update(['approved'=>$r->boolean('approve')]);
    return redirect('/ruang/komentar')->with('ok','Komentar diperbarui.');
 }
 public function channel(Request $r){
    $this->admin();
    $v=$r->validate(['name'=>'required|string|max:28|unique:channels,name']);
    DB::table('channels')->insert($v);
    return redirect('/ruang/kanal')->with('ok','Kanal ditambahkan.');
 }
 public function settings(Request $r){
    $this->admin();
    $v=$r->validate(['tagline'=>'required|string|max:45']);
    DB::table('settings')->where('name','tagline')->update(['value'=>$v['tagline']]);
    return redirect('/ruang/pengaturan')->with('ok','Identitas portal diperbarui.');
 }
 public function team(Request $r){
    $this->admin();
    if($r->filled('id')){
       $u=User::where('role','redaksi')->findOrFail($r->integer('id'));
       $u->active=!$u->active;$u->save();
    }else{
       $v=$r->validate(['name'=>'required|string|max:60','username'=>'required|alpha_dash:ascii|min:8|max:40|unique:users','password'=>'required|string|min:14|max:64']);
       $u=new User();$u->forceFill($v+['email'=>Str::uuid().'@mediaintel.test','role'=>'redaksi'])->save();
    }
    return redirect('/ruang/tim')->with('ok','Data tim diperbarui.');
 }
}
