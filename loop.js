// An interwoven continuous loop for Arcstratum.
(() => {
  const canvas = document.querySelector('#sculpture');
  const model = canvas.closest('.model');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'low-power' });
  if (!gl) return;
  const roll = -0.03;
  const startYaw = -0.18;
  const startPitch = 0.1;
  const scale = 0.238;
  const offset = -.045;
  const vertexSource = `#version 300 es
  precision highp float;
  in vec3 point, normal, tangent;
  in vec2 params;
  uniform vec3 angle;
  uniform vec2 shift;
  out vec3 world, axis, along;
  out vec2 data;
  void main() {
    vec3 c = cos(angle), s = sin(angle);
    mat3 yaw = mat3(c.x,0,s.x, 0,1,0, -s.x,0,c.x);
    mat3 pitch = mat3(1,0,0, 0,c.y,s.y, 0,-s.y,c.y);
    mat3 roll = mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1);
    mat3 rotation = roll * pitch * yaw;
    world = rotation * point;
    axis = rotation * normal;
    along = rotation * tangent;
    data = params;
    float w = 1. - world.z * .034;
    gl_Position = vec4(world.xy * shift.x + vec2(0.,shift.y*w), -world.z*.145, w);
  }`;
  const fragmentSource = `#version 300 es
  precision highp float;
  in vec3 world, axis, along;
  in vec2 data;
  out vec4 color;

  float soft(float x, float spread) { return exp(-x*x/(spread*spread)); }
  float grain(vec2 p) {
    vec3 a = fract(vec3(p.xyx) * .1031);
    a += dot(a,a.yzx + 33.33);
    return fract((a.x+a.y)*a.z) - .5;
  }
  float panel(vec3 r, vec3 aim, float size, float blur) {
    return 1.-smoothstep(size-blur,size+blur,length(r-normalize(aim)));
  }
  void main() {
    vec3 n = normalize(axis);
    vec3 view = normalize(vec3(0,0,1)-.034*world);
    vec3 binormal = normalize(cross(n,along));
    // Fade fine grooves as their spacing drops below a pixel.
    float v = data.x;
    float ao = data.y;
    float line = v * 48.;
    float blend = 1.-smoothstep(.22,.85,fwidth(line));
    float k = fract(line)-.5;
    float groove = smoothstep(.345,.5,abs(k))*blend;
    float bump = k * (1.+groove*2.) * .11;
    n = normalize(n + blend*bump*binormal);
    vec3 r = reflect(-view,n);
    float noise = grain(gl_FragCoord.xy);
    float fresnel = pow(1.-clamp(dot(n,view),0.,1.),3.);
    float high = .67+.26*n.y-.14*n.x;
    // Reflections of large studio panels and narrow strip lights.
    float env = .17 + .32*smoothstep(-.8,.15,r.y) + .09*high;
    env -= .38*soft(r.y+.10,.25);
    env += .34*soft(r.y+.68,.16) + .19*soft(r.y-.9,.19);
    env += .41*panel(r,vec3(-1.,.2,.35),.56,.24);
    env += .46*panel(r,vec3(.5,1.,-.6),.57,.15);
    env += .34*panel(r,vec3(1.,-.14,.38),.36,.13);
    env -= .15*panel(r,vec3(.85,.18,-.35),.62,.27);
    env += .33*soft(r.x+.42,.08)*smoothstep(.05,.45,r.y);
    env += .18*soft(r.x-.89,.055);
    env += .22*fresnel;
    float shine = .58*soft(r.y-.57-.33*r.x,.078)*smoothstep(-.35,.2,r.z);
    shine += .62*soft(r.x+.81,.057)*soft(r.y-.26,.42);
    shine += .49*soft(r.x-.91,.042)*soft(r.y+.16,.28);
    shine += .29*panel(r,vec3(.5,1.,-.6),.25,.13);
    shine += .23*soft(r.y+.64,.034);
    float contact = pow(ao,1.8);
    float light = (.62*high+.6*env+.13)*contact;
    float metallic = (.095+.89*env+.61*shine)*ao;
    vec3 silver = vec3(.996,.996,1.)*metallic;
    vec3 carbon = vec3(.97,.97,.99)*(.058+env*env*.49+shine*.56)*ao;
    vec3 orange = vec3(1.17,.33,.018)*pow(vec3(max(light,.0)),vec3(.72,1.23,1.5));
    orange += vec3(1.,.74,.57)*(.93*shine+.32*env*env*env+.22*fresnel)*ao;
    orange += vec3(.068,-.058,-.03)*ao;
    float band = abs(v-.5);
    vec3 rgb = mix(orange,carbon,smoothstep(.14,.148,band));
    rgb = mix(rgb,silver,smoothstep(.36,.368,band));
    color = vec4(rgb*(1.-groove*.21) + noise*.023,1.);
  }`;

  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part,source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    return part;
  }
  const program = gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const uniforms = {};
  for (const name of ['angle','shift']) uniforms[name]=gl.getUniformLocation(program,name);

  const {sin,cos,hypot} = Math;

  // Sweep a rounded rectangular cross-section around a trefoil curve.
  function createMesh() {
    const turn = Math.PI*2;
    const radius = .785;
    const lobes = 1.1;
    const depth = 1.12;
    const twist = 1;
    const aspect = 0.88;
    const path = u => [2*sin(2*u)-lobes*sin(u), 2*cos(2*u)+lobes*cos(u), depth*sin(3*u)];
    const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
    const unit = p => { const size=hypot(...p); return p.map(x=>x/size); };
    // Sample the other parts of the loop once to shade its inner folds.
    const dots = Array.from({length:54},(_,i)=>path(turn*i/54));

    function occlusion(p,n) {
      let shade=0;
      for (let i=0;i<dots.length;i++) {
        const q=dots[i];
        const x=q[0]-p[0], y=q[1]-p[1], z=q[2]-p[2];
        const d=x*x+y*y+z*z;
        const facing=Math.max(0,x*n[0]+y*n[1]+z*n[2]);
        shade+=facing/(d*d);
      }
      return Math.exp(-.37*shade);
    }

    const vertices=[], indices=[];
    const rings=288, sides=96;
    const exponent = 5;
    const phase = -0.48;
    const width = 0.7;
    const shape = [];
    for(let i=0;i<rings;i++){
      const u=turn*i/rings;
      const center=path(u);
      const tangent=unit([4*cos(2*u)-lobes*cos(u),-4*sin(2*u)-lobes*sin(u),3*depth*cos(3*u)]);
      const xAxis=unit(cross(cross(tangent,[-sin(2*u),-cos(2*u),0]),tangent));
      const yAxis=cross(xAxis,tangent);
      const twistAngle=phase+u*twist;
      const xx=xAxis.map((x,k)=>x*cos(twistAngle)+sin(twistAngle)*yAxis[k]);
      const yy=xAxis.map((x,k)=>yAxis[k]*cos(twistAngle)-sin(twistAngle)*x);
      const row=[];
      for(let j=0;j<sides;j++){
        const v=turn*j/sides;
        const size=radius*(Math.abs(cos(v))**exponent+Math.abs(sin(v))**exponent)**(-1/exponent);
        const p=center.map((c,k)=>c+size*(cos(v)*xx[k]*width+sin(v)*yy[k]*aspect));
        row.push(p);
      }
      shape.push(row);
    }
    // Use the neighbouring rows to keep the normals smooth across both seams.
    const diff=(a,b)=>unit([a[0]-b[0],a[1]-b[1],a[2]-b[2]]);
    for(let i=0;i<=rings;i++){
      const row=shape[i%rings];
      const prev=shape[(i+rings-1)%rings];
      const next=shape[(i+1)%rings];
      for(let j=0;j<=sides;j++){
        const p=row[j%sides];
        const tangent=diff(next[j%sides],prev[j%sides]);
        const across=diff(row[(j+1)%sides],row[(j+sides-1)%sides]);
        const n=unit(cross(tangent,across));
        vertices.push(...p,...n,...tangent,j/sides,occlusion(p,n));
        if(i && j){
          const k=i*(sides+1)+j;
          indices.push(k-sides-2,k-1,k,k-sides-2,k,k-sides-1);
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    ['point','normal','tangent','params'].forEach((name,i)=>{
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,name === 'params' ? 2 : 3,gl.FLOAT,false,44,i*12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    return indices.length;
  }

  const count = createMesh();
  let time=0, previous=0, frame=0, visible=false, paused=reduced.matches;
  let yaw=startYaw, pitch=startPitch, pointer=null, velocity=0;
  function draw() {
    const t=time*.001;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(uniforms.angle,yaw+.18*sin(t*.55),pitch+.13*sin(t*.72),roll+.11*sin(t*.44));
    gl.uniform2f(uniforms.shift,scale,offset+.014*sin(t*1.2));
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    model.classList.add('rendered');
  }
  function animate(now) {
    frame=0;
    if (!visible || paused || pointer || document.hidden) return;
    const dt = Math.min(now-previous,50);
    if (dt>=1000/32) {
      time+=dt;
      previous=now;
      yaw+=velocity*dt;
      velocity*=Math.exp(-dt/245);
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function resume() {
    if (visible && !frame && !paused && !document.hidden) frame=requestAnimationFrame(animate);
  }
  const resize = new ResizeObserver(() => {
    const size = Math.min(1200, Math.round(canvas.clientWidth * Math.min(2, Math.max(1.5, devicePixelRatio || 1))));
    if (size && (size!==canvas.width || size!==canvas.height)) {
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
    }
    draw();
  });
  resize.observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(canvas);
  document.addEventListener('visibilitychange',resume);
  canvas.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer=event;
    velocity=0;
  });
  canvas.addEventListener('pointermove',event=>{
    if (!pointer || pointer.pointerId!==event.pointerId) return;
    const delta=(pointer.clientX-event.clientX)*4/canvas.clientWidth;
    yaw+=delta;
    if (event.pointerType!=='touch') pitch=Math.max(-1.2,Math.min(1.2,pitch+(event.clientY-pointer.clientY)*.004));
    velocity=Math.max(-.003,Math.min(.003,delta/Math.max(10,event.timeStamp-pointer.timeStamp)));
    pointer=event;
    draw();
  });
  canvas.addEventListener('lostpointercapture',event=>{
    if (!pointer || pointer.pointerId!==event.pointerId) return;
    if (event.timeStamp-pointer.timeStamp>85) velocity=0;
    pointer=null;
    resume();
  });
  canvas.addEventListener('keydown',event=>{
    if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
    event.preventDefault();
    velocity=0;
    yaw += event.key === 'ArrowLeft' ? .21 : -.21;
    draw();
  });

  const motion = model.querySelector('.motion');
  function setPaused(value) {
    paused=value;
    velocity=0;
    if (motion) {
      motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
      motion.classList.toggle('paused',paused);
    }
    resume();
  }
  motion?.addEventListener('click',()=>setPaused(!paused));
  reduced.addEventListener('change',event=>setPaused(event.matches));
  setPaused(paused);
  canvas.addEventListener('webglcontextlost',()=>{
    paused=true;
    resize.disconnect();
    model.classList.remove('rendered');
  });
})();
