extends SceneTree

var lab
var failed=false

func _initialize():
 call_deferred("play")

func key(code,down):
 var ev=InputEventKey.new()
 ev.keycode=code
 ev.physical_keycode=code
 ev.pressed=down
 Input.parse_input_event(ev)
 Input.flush_buffered_events()

func tap(code=KEY_E):
 key(code,true)
 await physics_frame
 key(code,false)
 await physics_frame
 print(lab.screen," step=",lab.step," position=",lab.pos," hp=",lab.hp," state=",lab.state," prompt=",lab.focus())

func walk(code,goal):
 if failed:return
 key(KEY_SHIFT,true);key(code,true)
 var reached=false
 for i in 250:
  await physics_frame
  var current=lab.pos.x if code in [KEY_A,KEY_D] else lab.pos.y
  if (current>=goal if code in [KEY_D,KEY_S] else current<=goal):
   reached=true
   break
 key(code,false);key(KEY_SHIFT,false)
 if not reached:
  print("Blocked at ",lab.pos," going to ",goal," step=",lab.step," screen=",lab.screen)
  failed=true
  quit(1)

func press_button(title):
 for b in lab.ui.find_children("*","Button",true,false):
  if b.text==title:
   b.pressed.emit()
   await physics_frame
   return
 push_error("Missing button "+title)
 quit(1)

func play():
 lab=load("res://main.tscn").instantiate()
 root.add_child(lab)
 await physics_frame
 print("Opening screen: ",lab.screen)
 await press_button("NEW GAME")
 await walk(KEY_W,29.1)
 await tap()
 await tap(KEY_I)
 await tap(KEY_I)
 await walk(KEY_W,20.95)
 await walk(KEY_A,8.05)
 await tap()
 await walk(KEY_D,23.2)
 await tap()
 await walk(KEY_D,24.7)
 await tap()
 await tap(KEY_P)
 await press_button("MAIN MENU")
 await press_button("CONTINUE")
 await walk(KEY_A,8.15)
 for i in 70: await physics_frame
 print("Direct encounter: ",lab.state)
 await walk(KEY_D,16)
 await walk(KEY_S,29.85)
 await walk(KEY_A,10.6)
 await walk(KEY_W,26.45)
 key(KEY_C,true)
 for i in 600:
  await physics_frame
  if i%60==0:print("Lost sight check: ",lab.state," screen=",lab.screen," robot=",lab.guard.position)
 key(KEY_C,false)
 if lab.screen=="play": await tap(KEY_P)
 await press_button("MAIN MENU")
 await press_button("CONTINUE")
 await walk(KEY_D,26.4)
 await walk(KEY_W,10.45)
 await walk(KEY_A,23.7)
 await walk(KEY_W,7.9)
 await walk(KEY_A,16.05)
 await walk(KEY_W,4.4)
 await tap()
 await walk(KEY_W,-11)
 await walk(KEY_A,7.1)
 await walk(KEY_W,-16.5)
 await tap()
 await walk(KEY_S,-12)
 await walk(KEY_D,23.95)
 await walk(KEY_W,-16.5)
 await tap()
 await walk(KEY_D,25.2)
 await walk(KEY_W,-20.6)
 await walk(KEY_A,13.1)
 await walk(KEY_W,-23.6)
 await tap()
 await walk(KEY_D,15.95)
 await walk(KEY_W,-27.5)
 await tap()
 await walk(KEY_W,-35.8)
 await walk(KEY_A,13.2)
 await walk(KEY_W,-42.65)
 await walk(KEY_A,12.1)
 for i in 3:await tap()
 await walk(KEY_A,5.05)
 await tap()
 await tap(KEY_I)
 await press_button("03  /  Directive 7")
 print("Reading archive: ",lab.screen)
 await tap(KEY_P)
 await walk(KEY_D,19.9)
 for i in 3:await tap()
 await walk(KEY_A,16.05)
 await walk(KEY_W,-53.3)
 await tap()
 await walk(KEY_W,-59.3)
 await tap()
 await walk(KEY_W,-72)
 await walk(KEY_A,6.1)
 await walk(KEY_W,-75.5)
 await tap()
 await walk(KEY_D,16)
 print("Bridge camera height: ",lab.cam.position.y)
 if lab.cam.position.y<3: quit(1)
 await walk(KEY_D,24.95)
 await walk(KEY_W,-76.3)
 await tap()
 await walk(KEY_W,-82.65)
 await walk(KEY_A,12.05)
 for i in 3:await tap()
 await walk(KEY_D,15.95)
 await walk(KEY_W,-89.5)
 await tap()
 lab.tone.stop()
 lab.tone.stream=null
 OS.delay_msec(350)
 await process_frame
 quit(0 if lab.screen=="end" else 1)
