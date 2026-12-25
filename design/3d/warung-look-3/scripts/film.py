# One customer from the street to the goodbye.
FPS=24; END=300
def heading(a,b): return math.degrees(math.atan2(b[0]-a[0],-(b[1]-a[1])))
def walk(o,pts,f0,f1,end=None):
    "walks along the points between two frames, then turns to `end`"
    d=[0]
    for a,b in zip(pts,pts[1:]): d.append(d[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    r=None
    for i,p in enumerate(pts):
        f=f0+(f1-f0)*d[i]/d[-1]; o.location=(p[0],p[1],0); o.keyframe_insert('location',frame=f)
        if i<len(pts)-1:
            h=heading(p,pts[i+1]); f_=f+(7 if i else 0)
            if i or r is None: o.rotation_euler=(0,0,radians(h)); o.keyframe_insert('rotation_euler',frame=f_)
            o.keyframe_insert('rotation_euler',frame=f0+(f1-f0)*d[i+1]/d[-1]-(5 if i+2<len(pts) else 6)); r=h
    if end is not None: o.rotation_euler=(0,0,radians(end)); o.keyframe_insert('rotation_euler',frame=f1+5)
    n=(f1-f0)/19; play(o,'Walk',f0,n,5)
def mood(o,*keys):
    b=next(c for c in o.children if c.name.startswith(o.name) and c.type=='MESH')
    for f,m in keys: b['mood']=m; b.keyframe_insert('["mood"]',frame=f)
def curves(o):
    ad=o.animation_data
    if not ad or not ad.action: return []
    return [c for l in ad.action.layers for s in l.strips for bag in s.channelbags for c in bag.fcurves]
def blinks(base,off,to): 
    k=[(1,base)]
    for f in range(off,to,67): k+=[(f,3),(f+4,base)]
    return k
def film():
    P={n:bpy.data.objects[n] for n in('Tala','Ibu','Kid','Bapak','Nenek','Villager_1','Villager_2','Villager_3')}
    for n,o in P.items(): o.animation_data_clear(); play(o,'Counter' if n=='Tala' else 'Idle',1-hash_(n),12,base=True)
    walk(P['Ibu'],[(-5.6,-1.25),(-3.0,-1.05),(-1.92,-.36)],-4,72,26); walk(P['Kid'],[(-6.7,-1.35),(-3.7,-1.2),(-2.72,-.66)],2,86,30); walk(P['Bapak'],[(-7.6,-1.2),(-4.5,-1.0),(-3.5,-.42)],4,88,34)
    play(P['Tala'],'Wave',24); play(P['Ibu'],'Ask',86); play(P['Ibu'],'Pay',138); play(P['Ibu'],'Wave',182)
    walk(P['Ibu'],[(-1.92,-.36),(-1.55,-1.5),(3.6,-1.75)],232,340); walk(P['Kid'],[(-2.72,-.66),(-1.92,-.36)],246,266,26); walk(P['Bapak'],[(-3.5,-.42),(-2.72,-.66)],254,274,30); play(P['Tala'],'Wave',190)
    way=[(3.25,5.0),(3.15,3.75),(3.4,2.3),(3.3,.9),(3.2,-.3),(3.8,-1.1),(6.9,-1.25)]      # through the gate and down the path, one behind the other
    walk(P['Villager_1'],way,-40,150); walk(P['Villager_2'],way[:-1]+[(6.1,-1.25)],-20,154)
    mood(P['Tala'],(1,0),(22,1),(72,0),(118,3),(122,0),(150,1),(236,0),(262,3),(266,0)); mood(P['Ibu'],(1,0),(50,3),(54,0),(88,1),(126,0),(140,1),(170,0),(180,1),(260,0)); mood(P['Kid'],*blinks(0,40,220),(246,1)); mood(P['Bapak'],*blinks(0,64,300)); mood(P['Nenek'],(1,1)); mood(P['Villager_1'],*blinks(1,30,150)); mood(P['Villager_2'],(1,1)); mood(P['Villager_3'],*blinks(0,20,300))
    # the goods come to the counter, and go into the basket
    G=[o for o in coll('Goods').objects if o.type=='EMPTY' and o.name.split('.')[0] in('kecap','pack','soap')]; G.sort(key=lambda o:o.location.x)
    for i,o in enumerate(G):
        p=o.location.copy(); s=o.scale.copy(); f=92+i*7
        for fr,k,z in((1,0,0),(f,0,.0),(f+5,1.18,.10),(f+9,.95,0),(f+12,1,0),(156+i*5,1,0)): o.scale=s*max(k,.001); o.location=p+Vector((0,0,z)); o.keyframe_insert('scale',frame=fr); o.keyframe_insert('location',frame=fr)
        e=Vector((-1.62,-.50,.62)); o.location=p.lerp(e,.5)+Vector((0,0,.42)); o.scale=s*.9; o.keyframe_insert('location',frame=161+i*5); o.keyframe_insert('scale',frame=161+i*5); o.location=e; o.scale=s*.001; o.keyframe_insert('location',frame=167+i*5); o.keyframe_insert('scale',frame=168+i*5)
    # the money in her hand
    into('Film'); m=box('money',(.15,.075,.006),(0,.085,.0),toon('note','#7fb2f0'),.002); w=box('money2',(.075,.045,.008),(0,.085,0),toon('note-in','#eaf4ff'),.002)
    for o in(m,w):
        o.parent=P['Ibu']; o.parent_type='BONE'; o.parent_bone='hand.L'; o.location=(0,.0,.03); 
        for fr,h in((1,True),(142,False),(170,True)): o.hide_render=h; o.hide_viewport=h; o.keyframe_insert('hide_render',frame=fr); o.keyframe_insert('hide_viewport',frame=fr)
    # the camera watches the street, then comes closer to count, then goes back
    c=camera('Film_Camera',(0,0,0),(0,1,0),35); W=bpy.data.objects['Look_Wide']; C=bpy.data.objects['Look_Count']
    for fr,k in((1,W),(66,W),(98,C),(196,C),(230,W)):
        c.location=k.location; c.rotation_euler=k.rotation_euler; c.data.angle=k.data.angle; c.keyframe_insert('location',frame=fr); c.keyframe_insert('rotation_euler',frame=fr); c.data.keyframe_insert('lens',frame=fr)
    for o in list(P.values())+[next(x for x in o.children if x.type=='MESH') for o in P.values()]:
        for fc in curves(o):
            for k in fc.keyframe_points: k.interpolation='CONSTANT' if 'mood' in fc.data_path else 'LINEAR'
    s=bpy.context.scene; s.frame_start=1; s.frame_end=END; s.render.fps=FPS
def hash_(n): return sum(map(ord,n))%60
