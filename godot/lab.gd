extends Node3D

const SAVE = "user://checkpoint.json"
const PREFS = "user://preferences.json"
const CYAN = Color("54ffe6")
const RED = Color("ff4238")
const GOLD = Color("ffbc48")
const METAL = Color("486173")
const NAVY = Color("14232f")
const SPEED = 3.45
const FONT = preload("res://Cairo.ttf")
var data = JSON.parse_string(FileAccess.get_file_as_string("res://facility.json"))
var prefs = {"ar":false,"sensitivity":0.0022,"volume":0.35,"level":1,"large":false,"contrast":false,"hints":true}
var ui = CanvasLayer.new()
var world: Node3D
var cam: Camera3D
var screen = "home"
var step = 0
var hp = 100
var oxygen = 100.0
var pos = Vector2(16,32)
var heading = 0.0
var pitch = 0.0
var altitude = 0.0
var lift = 0.0
var bag = []
var records = []
var turns = [0,0,0]
var objects = {}
var obstacles = []
var materials = {}
var panels = []
var lasers = []
var doors = []
var barriers = []
var message = ""
var message_time = 0.0
var clock = 0.0
var scan = 0.0
var foot = 0.0
var objective: Label
var status: Label
var prompt: Label
var tips: Label
var marker: Label
var guard: Node3D
var drone: Node3D
var nav = AStarGrid2D.new()
var state = "PATROL"
var target = Vector2.ZERO
var route = 0
var alert = 0.0
var last_seen = 0.0
var attack = 0.0
var next_path = 0.0
var waypoint = Vector2.ZERO
var decoy = 0.0
var tone = AudioStreamPlayer.new()
var cubes = BoxMesh.new()
var hud_font = 20
var fog_zone: Node3D
var generator_light: MeshInstance3D
var power_lead: Node3D
var flash: ColorRect
var last_health=100
var pulse_time=0.0
var warning_light: DirectionalLight3D
var alarm_until=0.0

func _ready():
 if FileAccess.file_exists(PREFS): prefs.merge(JSON.parse_string(FileAccess.get_file_as_string(PREFS)),true)
 add_child(ui)
 add_child(tone)
 menu()

func t(s:String) -> String:
 return s.get_slice("|",1 if prefs.ar and s.contains("|") else 0)

func save_file(path,info):
 var f = FileAccess.open(path,FileAccess.WRITE)
 if f: f.store_string(JSON.stringify(info))

func checkpoint():
 save_file(SAVE,{"step":step,"bag":bag,"records":records,"turns":turns})

func sound(hz:float,duration=0.13):
 if prefs.volume<=0: return
 var wave = AudioStreamWAV.new()
 wave.format = AudioStreamWAV.FORMAT_8_BITS
 wave.mix_rate = 11025
 var raw = PackedByteArray()
 var n = int(duration*11025)
 for i in n: raw.append(roundi(90.0*sin(i*TAU*hz/11025.0)*(1.0-float(i)/n)*prefs.volume)&255)
 wave.data=raw
 tone.stream=wave
 tone.play()

func clear_ui(mode):
 screen=mode
 for node in ui.get_children():
  ui.remove_child(node)
  node.queue_free()
 hud_font=25 if prefs.large else 20
 Input.mouse_mode=Input.MOUSE_MODE_CAPTURED if mode=="play" else Input.MOUSE_MODE_VISIBLE

func style(color):
 var s=StyleBoxFlat.new()
 s.bg_color=color
 s.content_margin_left=13
 s.content_margin_right=13
 s.content_margin_top=4
 s.content_margin_bottom=4
 return s

func text(parent,s,size=20,color=Color.WHITE):
 var l=Label.new()
 l.text=t(s)
 l.add_theme_font_override("font",FONT)
 l.add_theme_font_size_override("font_size",size)
 l.add_theme_color_override("font_color",color)
 l.layout_direction=Control.LAYOUT_DIRECTION_RTL if prefs.ar else Control.LAYOUT_DIRECTION_LTR
 parent.add_child(l)
 return l

func button(parent,s,fn,first=false):
 var b=Button.new()
 b.text=t(s)
 b.custom_minimum_size=Vector2(325,48)
 b.add_theme_font_override("font",FONT)
 b.add_theme_font_size_override("font_size",hud_font)
 b.add_theme_color_override("font_color",NAVY if first else Color.WHITE)
 b.add_theme_stylebox_override("normal",style(CYAN if first else Color("10212eef")))
 b.add_theme_stylebox_override("hover",style(Color("156168")))
 b.pressed.connect(func():sound(620); fn.call())
 parent.add_child(b)
 return b

func menu():
 clear_ui("home")
 if is_instance_valid(world):
  world.queue_free()
  world=null
 var bg=TextureRect.new()
 bg.texture=preload("res://facility.jpg")
 bg.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 bg.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED
 ui.add_child(bg)
 bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var box=VBoxContainer.new()
 ui.add_child(box)
 box.position=Vector2(94,70)
 box.add_theme_constant_override("separation",10)
 text(box,"HELIX   /   LABORATORIES|هيليكس  /  المختبرات",18,CYAN)
 text(box,"SCIENCE LAB|مختبر العلوم",76)
 text(box,"THE LAST EXPERIMENT|التجربة الأخيرة",31,CYAN)
 button(box,"NEW GAME|لعبة جديدة",func(): begin_game(false),true)
 button(box,"CONTINUE|متابعة",func(): begin_game(true)).disabled=not FileAccess.file_exists(SAVE)
 button(box,"SETTINGS|الإعدادات",settings)
 button(box,"CONTROLS|التحكم",controls)
 button(box,"العربية|English",func(): prefs.ar=not prefs.ar;save_file(PREFS,prefs);menu())

func panel(mode,heading_text):
 clear_ui(mode)
 var bg=ColorRect.new()
 bg.color=Color("030a10ed")
 ui.add_child(bg)
 bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var box=VBoxContainer.new()
 bg.add_child(box)
 box.position=Vector2(165,32)
 box.custom_minimum_size.x=950
 box.add_theme_constant_override("separation",6)
 text(box,heading_text,34,CYAN)
 return box

func back():
 if is_instance_valid(world): hud()
 else: menu()

func controls():
 var box=panel("controls","CONTROLS|التحكم")
 text(box,"W A S D   ·   Move     /     Mouse   ·   Look\nShift   ·   Run     /     C   ·   Crouch     /     Space   ·   Jump\nE   ·   Use object     /     F   ·   Scan     /     H   ·   Hint\nI   ·   Inventory and archive     /     Q   ·   Sound decoy\nP   ·   Pause|W A S D   ·   تحرك     /     الفأرة   ·   انظر\nShift   ·   ركض     /     C   ·   انحناء     /     Space   ·   قفز\nE   ·   تفاعل     /     F   ·   مسح     /     H   ·   تلميح\nI   ·   الحقيبة والأرشيف     /     Q   ·   الطعم الصوتي\nP   ·   توقف",hud_font)
 button(box,"BACK|رجوع",back)

func settings():
 var box=panel("settings","SETTINGS|الإعدادات")
 for key in ["volume","sensitivity"]:
  text(box,"Volume|الصوت" if key=="volume" else "Sensitivity|الحساسية",hud_font)
  var slider=HSlider.new()
  slider.min_value=0 if key=="volume" else 0.0005
  slider.max_value=1 if key=="volume" else 0.005
  slider.step=0.0001
  slider.value=prefs[key]
  slider.value_changed.connect(func(v):prefs[key]=v;save_file(PREFS,prefs))
  box.add_child(slider)
 button(box,t("Difficulty: |الصعوبة: ")+t(["Easy|سهلة","Normal|عادية","Hard|صعبة"][prefs.level]),func():prefs.level=(int(prefs.level)+1)%3;save_file(PREFS,prefs);settings())
 for key in ["hints","large","contrast"]:
  var name_text={"hints":"Hints|تلميحات","large":"Large text|نص كبير","contrast":"High contrast|تباين عالٍ"}[key]
  button(box,t(name_text)+("   ✓" if prefs[key] else "   —"),func():prefs[key]=not prefs[key];save_file(PREFS,prefs);settings())
 button(box,"BACK|رجوع",back,true)

func pause_game():
 var box=panel("pause","PAUSED|إيقاف مؤقت")
 button(box,"RESUME|استئناف",hud,true)
 button(box,"SETTINGS|الإعدادات",settings)
 button(box,"CONTROLS|التحكم",controls)
 button(box,"RELOAD CHECKPOINT|تحميل نقطة الحفظ",func():begin_game(true))
 button(box,"MAIN MENU|القائمة الرئيسية",menu)

func inventory():
 var box=panel("inventory","INVENTORY|الحقيبة")
 var names=PackedStringArray()
 for i in bag: names.append(t(data.items[i]))
 text(box,str(bag.size())+"/5   "+"  /  ".join(names),hud_font)
 text(box,"Research archive|أرشيف الأبحاث",24,CYAN)
 for i in records:
  button(box,t(data.logs[i]).get_slice("\n",0),func():
   var area=panel("log","Research archive|أرشيف الأبحاث")
   var page=text(area,data.logs[i],hud_font)
   page.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
   button(area,"BACK|رجوع",inventory))
 button(box,"BACK|رجوع",hud,true)

func hud_label(s,p):
 var l=text(ui,s,hud_font)
 l.add_theme_stylebox_override("normal",style(Color.BLACK if prefs.contrast else Color("061219dd")))
 l.position=p
 return l

func hud():
 clear_ui("play")
 objective=hud_label("",Vector2(32,24))
 status=hud_label("",Vector2(32,635))
 prompt=hud_label("",Vector2.ZERO)
 tips=hud_label("",Vector2.ZERO)
 marker=text(ui,"",22,CYAN)
 flash=ColorRect.new()
 flash.mouse_filter=Control.MOUSE_FILTER_IGNORE
 ui.add_child(flash)
 flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 flash.color=Color(1,0,0,0)
 last_health=hp
 var cross=text(ui,"+",22)
 cross.position=get_viewport().get_visible_rect().size/2-Vector2(7,20)

func stage():
 return 0 if step<4 else 1 if step<8 else 2 if step<11 else 3

func begin_game(resume):
 if is_instance_valid(world): world.queue_free()
 world=Node3D.new()
 add_child(world)
 objects.clear();obstacles.clear();panels.clear();lasers.clear();doors.clear();barriers.clear()
 step=0;bag=[];records=[];turns=[0,0,0]
 if resume:
  var d=JSON.parse_string(FileAccess.get_file_as_string(SAVE))
  step=int(d.step)
  bag=d.bag.map(func(v):return int(v))
  records=d.records.map(func(v):return int(v))
  turns=d.turns.map(func(v):return int(v))
 pos=Vector2(24,21) if step==3 else Vector2(16,[32,-3,-35,-67][stage()])
 heading=0;pitch=0;hp=100;oxygen=100;altitude=0;lift=0;clock=0;attack=0;foot=0;decoy=0;scan=5;alarm_until=0;pulse_time=0
 cam=Camera3D.new()
 world.add_child(cam)
 cam.fov=70
 cam.far=60
 cam.current=true
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("081823")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("ccedff")
 env.ambient_light_energy=0.63
 env.fog_enabled=true
 env.fog_density=0.034
 env.fog_light_color=Color("102633")
 cam.environment=env
 var light=DirectionalLight3D.new()
 warning_light=light
 light.rotation_degrees=Vector3(-57,-32,0)
 world.add_child(light)
 construct()
 deploy()
 checkpoint()
 hud()
 say("Checkpoint restored|استرجعت نقطة الحفظ" if resume else "W A S D  ·  Move     /     Mouse  ·  Look     /     P  ·  Pause|تحرك بالمفاتيح وانظر بالفأرة وتوقف باستخدام P",5)

func block(parent,p,d,color,lit=false):
 var o=MeshInstance3D.new()
 o.mesh=cubes
 var key=str(color)+str(lit)
 if not materials.has(key):
  var m=StandardMaterial3D.new()
  m.albedo_color=color
  if lit: m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  materials[key]=m
 o.material_override=materials[key]
 o.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(o)
 o.position=p;o.scale=d
 return o

func floor_at(p:Vector2):
 var row=roundi(p.y/4)+24
 var col=roundi(p.x/4)
 return row>=0 and row<data.map.size() and col>=0 and col<9 and data.map[row][col]=="."

func raised(p:Vector2):
 if 2 not in records or p.y> -74 or p.y< -78: return 0.0
 return max(0.0,min(1.6,(p.x-10)*0.4,(22-p.x)*0.4))

func clear(p:Vector2,r=0.29):
 if p.y> -78-r and p.y< -74+r and p.x>10-r and p.x<22+r and (2 not in records or p.y> -74.3-r or p.y< -77.7+r): return false
 if p.y<=[0,-32,-64,-98][stage()]+r: return false
 for a in [-r,r]:
  for b in [-r,r]:
   if not floor_at(p+Vector2(a,b)): return false
 for rect in obstacles:
  if rect.grow(r).has_point(p): return false
 return true

func sees(a:Vector2,b:Vector2):
 var count=ceili(a.distance_to(b)*4)
 for i in range(1,count):
  if not clear(a.lerp(b,float(i)/count),0.01): return false
 return true

func build_nav():
 nav.region=Rect2i(0,-97,33,132)
 nav.cell_size=Vector2.ONE
 nav.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
 nav.update()
 for x in range(33):
  for z in range(-97,35): nav.set_point_solid(Vector2i(x,z),not clear(Vector2(x,z),0.4))

func station(id,x,z,title,goal=-1,c=CYAN):
 var g=Node3D.new()
 world.add_child(g)
 g.position=Vector3(x,0,z)
 block(g,Vector3(0,0.55,0),Vector3(1.1,1.1,0.88),NAVY)
 block(g,Vector3(0,1.13,0),Vector3(1.2,0.12,1),METAL)
 block(g,Vector3(0,1.37,0),Vector3(0.58,0.33,0.32),c,true)
 block(g,Vector3(0,0.9,0),Vector3(1.12,0.055,0.9),c,true)
 var l=Label3D.new()
 l.font=FONT;l.text=t(title);l.font_size=42;l.pixel_size=0.004
 l.position.y=2.5 if id.begins_with("mirror") else 1.96
 l.modulate=c;l.billboard=BaseMaterial3D.BILLBOARD_ENABLED
 l.visibility_range_end=9
 g.add_child(l)
 var rect=Rect2(x-0.55,z-0.44,1.1,0.88)
 obstacles.append(rect)
 objects[id]={"group":g,"rect":rect,"p":Vector2(x,z),"name":t(title),"goal":goal}
 return g

func construct():
 for j in data.map.size():
  for i in 9:
   if data.map[j][i]!=".": continue
   var base=Vector3(i*4,0,(j-24)*4)
   var accent=RED if j<8 else Color("b58bff") if j<16 else Color("9dff70") if j<24 else CYAN
   block(world,base+Vector3.DOWN*0.1,Vector3(3.96,0.2,3.96),METAL)
   block(world,base+Vector3.UP*4.5,Vector3(4,0.25,4),NAVY)
   if (j+i)%2==0: block(world,base+Vector3.UP*4.27,Vector3(2.4,0.14,0.35),Color("deffff"),true)
   for dir in [Vector3.LEFT,Vector3.RIGHT,Vector3.FORWARD,Vector3.BACK]:
    if floor_at(Vector2(base.x+dir.x*4,base.z+dir.z*4)): continue
    var wall=Node3D.new()
    world.add_child(wall)
    wall.position=base+dir*2
    wall.rotation.y=atan2(dir.x,dir.z)
    block(wall,Vector3(0,2.2,0.1),Vector3(4,4.5,0.2),METAL)
    block(wall,Vector3(0,1,0),Vector3(3.98,2,0.1),NAVY)
    block(wall,Vector3(0,2,-0.05),Vector3(4,0.09,0.13),accent,true)
    for k in [-1,1]:
     block(wall,Vector3(1.8*k,2.25,-0.09),Vector3(0.28,4.5,0.23),NAVY)
     block(wall,Vector3(1.8*k,2.8,-0.22),Vector3(0.08,0.9,0.04),accent,true)
 for p in [Vector2(12.9,28),Vector2(19.1,28),Vector2(4,16),Vector2(28,16),Vector2(5,-10),Vector2(27,-20),Vector2(8,-52),Vector2(24,-45),Vector2(16,-80)]:
  obstacles.append(Rect2(p-Vector2.ONE,Vector2(2,2)))
  var c=GOLD if p.y< -64 else CYAN
  for k in 5: block(world,Vector3(p.x,k+0.25,p.y),Vector3(1.95,0.35,1.95),NAVY)
  block(world,Vector3(p.x,2.15,p.y),Vector3(1.5,4.25,1.5),c,true)
 for p in [Vector2(4,24),Vector2(11,16),Vector2(21,17),Vector2(28,22),Vector2(28,12),Vector2(12,5),Vector2(20,5)]:
  obstacles.append(Rect2(p-Vector2(0.75,0.75),Vector2(1.5,1.5)))
  block(world,Vector3(p.x,0.8,p.y),Vector3(1.5,1.6,1.5),NAVY)
  block(world,Vector3(p.x,0.8,p.y),Vector3(1.55,1,1.55),METAL)
 for x in [10,22]: barriers.append(block(world,Vector3(x,2,-76),Vector3(0.2,4,4),NAVY))
 for j in 24:
  var x=10.25+j*0.5
  var h=min(0.2+j*0.2,1.6,4.8-j*0.2)
  block(world,Vector3(x,h/2,-76),Vector3(0.5,h,3.9),METAL)
  for side in [-1,1]:
   block(world,Vector3(x,h+0.03,-76+side*1.58),Vector3(0.5,0.05,0.1),GOLD,true)
   block(world,Vector3(x,h+0.76,-76+side*1.8),Vector3(0.5,0.1,0.1),CYAN,true)
 if step==0: station("scanner",16,28,data.items[0],0)
 if step<2: station("wire",8,19,data.items[1],1,GOLD)
 if 2 not in bag: station("gloves",5,12,data.items[2])
 station("bad",23.25,19.91,"24 V|٢٤ فولت",-1,GOLD)
 station("power",24.75,19.91,"12 V|١٢ فولت",2,GOLD)
 block(world,Vector3(24,1.5,18.8),Vector3(3,3,1.4),NAVY)
 generator_light=block(world,Vector3(24,2.72,19.55),Vector3(2.7,0.18,0.1),RED,true)
 power_lead=Node3D.new();world.add_child(power_lead)
 block(power_lead,Vector3(24.75,0.7,20.45),Vector3(0.09,1.4,0.09),GOLD,true)
 block(power_lead,Vector3(25.25,0.08,20.45),Vector3(1.08,0.09,0.09),GOLD,true)
 block(power_lead,Vector3(25.75,0.08,19.6),Vector3(0.09,0.09,1.76),GOLD,true)
 obstacles.append(Rect2(22.5,18.1,3,1.4))
 for i in 4:
  station("med"+str(i),12,[29,-4,-36,-68][i],"Recovery|علاج",-1,Color.GREEN)
  if i not in records: station("log"+str(i),[27,27,5,27][i],[24,-12,-44,-76][i],"Research log|سجل بحث",-1,GOLD)
  if i<3:
   doors.append(block(world,Vector3(16,2,-32*i),Vector3(4,4,0.24),NAVY))
   var n=[3,7,10][i]
   if step<=n: station("exit"+str(i),16,3.1-i*32,"Airlock|بوابة العبور",n)
 if 3 not in bag: station("mask",19,-5,data.items[3])
 if step<5: station("sample",7,-18,data.items[5],4,Color.GREEN_YELLOW)
 station("analyze",24,-18,"Spectrometer|مطياف",5)
 station("metal",13,-25,"Metal port|فلز",6,GOLD)
 station("nonmetal",19,-25,"Nonmetal port|لافلز",-1,GOLD)
 fog_zone=Node3D.new();world.add_child(fog_zone)
 for k in 5: block(fog_zone,Vector3(7,0.02,-11-k*2.5),Vector3(7,0.03,0.15),Color.GREEN_YELLOW,true)
 for i in 3:
  var a=[12,20,12][i]
  var z=-84 if i==2 else -44
  var g=station("mirror"+str(i),a,z,"Mirror|مرآة",13 if i==2 else 8)
  panels.append(block(g,Vector3(0,1.9,0),Vector3(1.4,1,0.14),Color("cbeaff"),true))
  var ray=Node3D.new();g.add_child(ray);lasers.append(ray)
  block(ray,Vector3(0,1.9,-4),Vector3(0.06,0.06,8),RED,true)
  if i!=1: block(g,Vector3(0,1.9,2),Vector3(0.06,0.06,4),RED,true)
 block(world,Vector3(20,1.9,-52),Vector3(1,1,0.35),GOLD,true)
 block(world,Vector3(20,1.9,-84),Vector3(0.35,1,1),GOLD,true)
 if step<=9: station("backup",16,-55,"Backup power|طاقة احتياطية",9)
 if step<12: station("kit",6,-77,data.items[4],11,GOLD)
 if step<=12: station("pump",25,-78,"Pump|مضخة",12)
 station("restart",16,-91,"Manual restart|إعادة تشغيل يدوية",14)
 guard=Node3D.new();world.add_child(guard)
 block(guard,Vector3.ZERO,Vector3(1.2,0.7,1.24),METAL)
 block(guard,Vector3(0,0,-0.65),Vector3(0.86,0.16,0.12),RED,true)
 for i in [-1,1]:
  for j in [-1,1]: block(guard,Vector3(i*0.7,-0.4,j*0.42),Vector3(0.26,0.9,0.28),NAVY).rotation.z=i*0.35
 drone=Node3D.new();world.add_child(drone)
 block(drone,Vector3.ZERO,Vector3(1.85,0.38,0.8),METAL)
 block(drone,Vector3(0,0,0.42),Vector3(0.57,0.17,0.09),RED,true)
 refresh()
 build_nav()

func refresh():
 generator_light.material_override=materials[str(CYAN if step>=3 else RED)+str(true)]
 power_lead.visible=step>=3
 for gate in barriers: gate.visible=2 not in records
 for i in 3:
  doors[i].visible=stage()<=i
  panels[i].rotation.y=-turns[i]*PI/4
  lasers[i].rotation.y=PI+(PI/2 if i==1 else 0.0)-turns[i]*PI/2
  lasers[i].visible=i!=1 or turns[0]==3
 fog_zone.visible=step<7
 guard.visible=step>=3 and step!=10
 drone.visible=step>=4 and step<7

func deploy():
 guard.position=[Vector3(8,0.85,10),Vector3(24,0.85,-20),Vector3(20,0.85,-52),Vector3(24,0.85,-84)][stage()]
 guard.scale=Vector3.ONE*(1.3 if stage()==3 else 1.0)
 state="PATROL";route=0;alert=0;next_path=0;last_seen=0

func facing(): return Vector2(-sin(heading),-cos(heading))

func focus():
 var best=0.65
 var id=""
 for key in objects:
  var delta=objects[key].p-pos
  var cos_angle=delta.normalized().dot(facing())
  if delta.length()<2.85 and cos_angle>best and sees(pos,pos+delta*0.6):
   best=cos_angle;id=key
 return id

func say(s,duration=3):
 message=t(s);message_time=clock+duration

func use():
 var id=focus()
 if id=="":
  say("Move closer and face the device|اقترب وواجه الجهاز")
  return
 var obj=objects[id]
 var remove=true
 sound(620)
 if id.begins_with("med"):
  hp=100;say("Health restored|تم العلاج");return
 elif id.begins_with("log"):
  var i=int(id.right(1));records.append(i);say(data.logs[i],7)
 elif id=="gloves" or id=="mask":
  bag.append(2 if id=="gloves" else 3);say(obj.name)
 elif id=="bad" and step==2:
  if 2 not in bag: hp-=10
  sound(75);say("Overload · Cable rating is 12 V|حمل زائد · يتحمل الكابل ١٢ فولت");return
 elif id=="nonmetal" and step==6:
  say("Iron is a conductor. Check the other port.|الحديد موصل. تحقق من الطرف الآخر.");return
 elif id=="analyze" and step==6:
  say("Spectrum: Fe · Iron|الطيف: حديد");return
 elif obj.goal!=step:
  say(data.goals[step]);return
 elif id.begins_with("mirror"):
  var i=int(id.right(1))
  turns[i]=(turns[i]+1)%4
  if (step==8 and turns[0]==3 and turns[1]==3) or (step==13 and turns[2]==3):
   step+=1;sound(900);say("Receiver aligned|تمت المحاذاة")
  else: say("Rotated 45°|دارت ٤٥ درجة",1)
  remove=false
 elif id=="restart":
  var ending=panel("end","SIGNAL RESTORED|عادت الإشارة")
  var story=text(ending,"The reactor hums back to life. The staff exits release.\n\nDirective 7 ordered security to protect the specimen at the expense of the crew. You broke that order. You transmit the evidence. Someone answers.|عاد المفاعل للعمل وفُتحت أبواب الخروج.\n\nأمر التوجيه السابع الأمن بحماية العينة على حساب الموظفين. أبطلت ذلك الأمر وأرسلت الأدلة. أجابك أحدهم.",hud_font)
  story.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  button(ending,"MAIN MENU|القائمة الرئيسية",menu);return
 else:
  step+=1
  if id.begins_with("exit"):
   deploy();alarm_until=0;hp=min(100,hp+[60,40,15][prefs.level]);say("Checkpoint saved|حفظ التقدم")
  match id:
   "scanner": bag.append(0);say("F · Scan    I · Inventory    H · Hint|F · مسح    I · الحقيبة    H · تلميح",5)
   "wire": bag.append(1);say("Cable rating: 12 V|جهد الكابل ١٢ فولت")
   "power":
    bag.erase(1);remove=false;alarm_until=clock+7;investigate(Vector2(20,20));sound(210,0.8);say("Lockdown    C · Crouch    Q · Sound decoy|إغلاق أمني    C · انحناء    Q · طعم صوتي",6)
   "sample": bag.append(5);say("Sample sealed|تم إغلاق العينة")
   "analyze": remove=false;say("Spectrum: Fe · Iron|الطيف: حديد",8)
   "metal": bag.erase(5);oxygen=100;say("Ventilation restored|عادت التهوية")
   "kit": bag.append(4);say(obj.name)
   "pump": say("Coolant circulating|سائل التبريد يتدفق")
   "backup": state="DISABLED";say("Backup online|تعمل الطاقة الاحتياطية")
 if remove:
  obj.group.queue_free();objects.erase(id);obstacles.erase(obj.rect);build_nav()
 scan=clock+4
 refresh();checkpoint()

func investigate(p):
 target=p;last_seen=clock;state="INVESTIGATE";next_path=0

func patrol(dt,crouch,running):
 if not guard.visible: return ""
 var g=Vector2(guard.position.x,guard.position.z)
 var dist=g.distance_to(pos)
 var diff=prefs.level
 if drone.visible:
  var dp=Vector2(16+sin(clock*0.65)*6,-20)
  drone.position=Vector3(dp.x,2.7,dp.y)
  if not crouch and dp.distance_to(pos)<5 and sees(dp,pos) and state=="PATROL":
   investigate(pos);alarm_until=clock+4;sound(980,0.5)
 var field=Vector2(-sin(guard.rotation.y),-cos(guard.rotation.y))
 var spotted=dist<(5 if crouch else 9)+diff and sees(g,pos) and (dist<2 or field.dot(g.direction_to(pos))>0.48 or state=="CHASE")
 alert=clamp(alert+dt*((0.5 if crouch else 1.0)*(1+diff*0.4) if spotted else -0.7),0.0,1.0)
 if spotted:
  target=pos;last_seen=clock
  if state!="CHASE":
   state="ALERT"
   if alert>=1: state="CHASE";sound(890,0.5)
  if state=="CHASE" and dist<1.65 and attack<clock:
   hp-=20;attack=clock+1.15;sound(65,0.4)
 elif state=="ALERT": investigate(target)
 elif state=="CHASE":
  if clock-last_seen>1.6: state="SEARCH";last_seen=clock
 elif running and dist<10+diff: investigate(pos)
 if state=="INVESTIGATE" and (g.distance_to(target)<1.3 or clock-last_seen>9): state="SEARCH";last_seen=clock
 if state=="SEARCH":
  if clock-last_seen>3+diff: state="RETURN"
  elif g.distance_to(target)<1.4:
   guard.rotation.y+=dt*2.8;return t("Searching|بحث")
 if state in ["PATROL","RETURN"]:
  var routes=[[[8,20],[20,20],[24,14],[20,8],[8,8]],[[24,-20],[20,-24],[8,-20],[8,-12],[24,-12]],[[20,-48],[16,-52],[12,-48],[8,-44],[20,-44]],[[24,-76],[20,-84],[12,-84],[8,-76],[16,-72]]]
  var point=routes[stage()][route]
  target=Vector2(point[0],point[1])
  if g.distance_to(target)<1.3: route=(route+1)%5;state="PATROL"
 if clock>=next_path:
  next_path=clock+0.25
  var start_cell=Vector2i(g.round())
  var path=nav.get_point_path(start_cell,Vector2i(target.round()),true)
  waypoint=path[1] if path.size()>1 else target
 var dir=g.direction_to(target if sees(g,target) else waypoint)
 guard.rotation.y=atan2(-dir.x,-dir.y)
 var speed=0 if state=="ALERT" else (3.2+diff*0.48 if state=="CHASE" else 1.75)
 var next=g+dir*speed*dt
 if clear(Vector2(next.x,g.y),0.39): g.x=next.x
 if clear(Vector2(g.x,next.y),0.39): g.y=next.y
 guard.position=Vector3(g.x,raised(g)+0.86+0.04*sin(clock*11),g.y)
 return t({"ALERT":"Suspicion|اشتباه","CHASE":"Detected · Hide|تم رصدك · اختبئ","INVESTIGATE":"Searching|بحث","SEARCH":"Searching|بحث"}.get(state,""))

func _unhandled_input(e):
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode in [KEY_ESCAPE,KEY_P]:
   if screen=="play": pause_game()
   elif screen in ["pause","settings","inventory","controls","log"]: back()
   return
  if screen=="inventory" and e.keycode==KEY_I: hud();return
  if screen!="play": return
  match e.keycode:
   KEY_E: use()
   KEY_I: inventory()
   KEY_F:
    if step>0: scan=clock+7;sound(1040)
   KEY_Q:
    if guard.visible and decoy<clock and state!="CHASE":
     var p=pos
     for i in 16:
      if clear(p+facing()*0.5): p+=facing()*0.5
     investigate(p);decoy=clock+5;sound(320,0.3)
   KEY_H:
    if prefs.hints:
     scan=clock+7
     say({2:"Match the cable rating.|طابق جهد الكابل.",6:"Iron is a metal.|الحديد فلز.",8:"Send light east, then north.|وجه الضوء شرقاً ثم شمالاً.",13:"Aim east.|وجه الضوء شرقاً."}.get(step,data.goals[step]),6)
   KEY_SPACE:
    if altitude==0: lift=5
 if screen=="play" and e is InputEventMouseMotion:
  heading-=e.relative.x*prefs.sensitivity
  pitch=clamp(pitch-e.relative.y*prefs.sensitivity,-1.45,1.45)

func held(key): return int(Input.is_key_pressed(key))

func _physics_process(dt):
 if screen!="play": return
 clock+=dt
 var crouch=held(KEY_C)>0
 var forward=held(KEY_W)-held(KEY_S)
 var side=held(KEY_D)-held(KEY_A)
 heading+=dt*2*(held(KEY_LEFT)-held(KEY_RIGHT))
 var running=held(KEY_SHIFT)>0 and not crouch and (forward or side)
 var motion=(facing()*forward+facing().rotated(PI/2)*side).normalized()*(1.65 if crouch else 5.9 if running else SPEED)*dt
 if clear(pos+Vector2(motion.x,0)): pos.x+=motion.x
 if clear(pos+Vector2(0,motion.y)): pos.y+=motion.y
 lift-=dt*14;altitude=max(0.0,altitude+lift*dt)
 if clock>foot and motion.length()>0 and altitude==0:
  sound(83,0.09);foot=clock+(0.29 if running else 0.48)
 cam.position=Vector3(pos.x,raised(pos)+(1.06 if crouch else 1.68)+altitude,pos.y)
 cam.rotation=Vector3(pitch,heading,0)
 if step>=4 and step<7 and pos.x<11 and pos.y< -9 and pos.y> -23:
  oxygen=max(0,oxygen-dt*(4+prefs.level*2)*(0.28 if 3 in bag else 1.0))
  if oxygen==0 and attack<clock: hp-=8;attack=clock+1
 else: oxygen=min(100,oxygen+dt*12)
 var warning=patrol(dt,crouch,running)
 if oxygen<50: warning=t("Low oxygen · Leave the mist|الأكسجين منخفض · غادر الضباب")
 if hp<last_health: flash.color.a=0.32
 flash.color.a=max(0.0,flash.color.a-dt*0.9)
 last_health=hp
 warning_light.light_color=Color("ff5345") if clock<alarm_until and sin(clock*7)>0 else Color.WHITE
 if clock>pulse_time and not running and not tone.playing:
  pulse_time=clock+2.3
  sound(51+stage()*7,1.35)
 if hp<=0:
  var box=panel("dead","SIGNAL LOST|انقطع الاتصال")
  button(box,"LOAD CHECKPOINT|تحميل نقطة الحفظ",func():begin_game(true),true)
  button(box,"MAIN MENU|القائمة الرئيسية",menu);return
 objective.text="0"+str(stage()+1)+"   /   "+t(data.stages[stage()])+"\n"+t(data.goals[step])
 status.text=t("Health |الصحة ")+str(hp)+t("    /    Oxygen |    /    الأكسجين ")+str(roundi(oxygen))+"%    "+warning
 var id=focus()
 var size=get_viewport().get_visible_rect().size
 prompt.visible=id!=""
 if id!="": prompt.text="[ E ]   "+objects[id].name;prompt.position=size*Vector2(0.5,0.59)-prompt.size/2
 tips.visible=clock<message_time
 tips.text=message;tips.position=size*Vector2(0.5,0.76)-tips.size/2
 marker.visible=false
 if clock<scan or step==0 or prefs.level==0:
  for key in objects:
   if objects[key].goal!=step: continue
   if step==8 and key!=("mirror1" if turns[0]==3 else "mirror0"): continue
   var obj=objects[key]
   var point=obj.group.position+Vector3.UP*2.4
   var loc=cam.unproject_position(point)
   if cam.is_position_behind(point): loc=Vector2(15 if (obj.p-pos).dot(facing().rotated(PI/2))<0 else size.x-90,size.y*0.5)
   marker.position=loc.clamp(Vector2(12,120),size-Vector2(90,110))
   marker.text="◇ "+str(roundi(pos.distance_to(obj.p)))+t(" m| م")
   marker.visible=true
   break
