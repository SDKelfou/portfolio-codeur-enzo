export const COMMON = `
precision highp float;
precision highp sampler3D;
uniform float uT;
uniform vec3 uSun;
uniform sampler3D uNoise;

float sat(float x){return clamp(x,0.,1.);}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}

vec3 wave(vec2 p){
  float h=0.;vec2 g=vec2(0.);
  float a=.2,f=.22,s=.9;vec2 d=normalize(vec2(.8,.6));
  for(int i=0;i<5;i++){
    float ph=dot(p,d)*f+uT*s;
    float e=exp(sin(ph)-1.);
    h+=a*e;g+=a*f*e*cos(ph)*d;
    p+=d*e*.5;
    d=mat2(.36,.93,-.93,.36)*d;a*=.68;f*=1.62;s*=1.2;
  }
  return vec3(h-.3,g);
}

float caustic(vec2 p){
  p=mod(p*.9,6.2831)-250.;
  vec2 i=p;float c=1.;
  for(int n=0;n<4;n++){
    float t=uT*.55*(1.-3.5/float(n+1));
    i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));
  }
  c/=4.;c=1.17-pow(c,1.4);
  return pow(abs(c),8.);
}

vec3 waterCol(float y){
  vec3 c=vec3(.035,.40,.46);
  c=mix(c,vec3(.010,.20,.34),smoothstep(0.,-30.,y));
  c=mix(c,vec3(.004,.085,.215),smoothstep(-24.,-66.,y));
  c=mix(c,vec3(.0015,.028,.10),smoothstep(-60.,-112.,y));
  c=mix(c,vec3(.0004,.0045,.017),smoothstep(-108.,-172.,y));
  c=mix(c,vec3(.0008,.012,.030),smoothstep(-205.,-285.,y));
  return c;
}

vec3 skyOver(vec3 d){
  float h=max(d.y,0.);
  float s=max(dot(d,uSun),0.);
  vec3 zen=vec3(.010,.040,.19),mid=vec3(.075,.150,.46),hor=mix(vec3(.26,.26,.62),vec3(1.55,.50,.20),pow(s,2.)*.85+.15*smoothstep(-.4,1.,dot(normalize(d.xz+1e-4),normalize(uSun.xz))));
  vec3 c=mix(hor,mid,smoothstep(0.,.2,h));
  c=mix(c,zen,smoothstep(.12,.75,h));
  c+=vec3(1.2,.55,.22)*pow(s,9.)*.32+vec3(1.4,.85,.5)*pow(s,90.)*.8;
  return c;
}

vec3 skyUnder(vec3 d){
  float s=max(dot(normalize(vec3(d.x,d.y+.12,d.z)),uSun),0.);
  vec3 c=mix(vec3(.25,.43,.62),vec3(.13,.25,.43),smoothstep(0.,.6,d.y));
  c+=vec3(1.1,.58,.30)*pow(s,8.)*.6;
  return c;
}
`;

export const QUAD_VS = `
out vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;

export const SOFT = `
uniform sampler2D uDepth;
uniform vec2 uRes;
void clipDepth(){ if(gl_FragCoord.z>texture(uDepth,gl_FragCoord.xy/uRes).r) discard; }
`;
