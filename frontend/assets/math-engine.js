
/* ماشین حساب — safe, dependency-free expression engine (preview build) */
(function (global) {
  'use strict';

  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
  class Rational {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) { n = -n; d = -d; }
      const g = gcd(n, d); this.n = n / g; this.d = d / g;
    }
    static fromDecimal(s) {
      const raw = String(s).toLowerCase();
      if (raw.includes('e')) return Rational.fromNumber(Number(raw));
      const neg = raw.startsWith('-'); const t = raw.replace(/^[+-]/, '');
      const [whole = '0', frac = ''] = t.split('.');
      const scale = 10n ** BigInt(frac.length);
      const n = BigInt((whole || '0') + frac || '0') * (neg ? -1n : 1n);
      return new Rational(n, scale);
    }
    static fromNumber(x) {
      if (!Number.isFinite(x)) return x;
      if (Number.isInteger(x) && Math.abs(x) < Number.MAX_SAFE_INTEGER) return new Rational(BigInt(x));
      return Rational.fromDecimal(Number(x).toPrecision(15));
    }
    add(b) { return new Rational(this.n * b.d + b.n * this.d, this.d * b.d); }
    sub(b) { return new Rational(this.n * b.d - b.n * this.d, this.d * b.d); }
    mul(b) { return new Rational(this.n * b.n, this.d * b.d); }
    div(b) { return new Rational(this.n * b.d, this.d * b.n); }
    pow(k) { if (k === 0n) return new Rational(1n); if (k < 0n) return new Rational(this.d ** (-k), this.n ** (-k)); return new Rational(this.n ** k, this.d ** k); }
    toNumber() { return Number(this.n) / Number(this.d); }
    toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
  }
  const isRat = v => v instanceof Rational;
  const isComplex = v => v && typeof v === 'object' && 're' in v && 'im' in v;
  const C = (re, im = 0) => ({ re: Number(re), im: Number(im) });
  const toComplex = v => isComplex(v) ? v : C(toNumber(v), 0);
  const toNumber = v => isRat(v) ? v.toNumber() : isComplex(v) ? (Math.abs(v.im) < 1e-14 ? v.re : NaN) : Number(v);
  const isReal = v => !isComplex(v) || Math.abs(v.im) < 1e-14;
  const fromReal = v => Number.isFinite(v) ? v : v;
  const cAdd = (a,b) => C(a.re+b.re,a.im+b.im);
  const cSub = (a,b) => C(a.re-b.re,a.im-b.im);
  const cMul = (a,b) => C(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re);
  const cDiv = (a,b) => { const d=b.re*b.re+b.im*b.im; if(d===0) throw new Error('Division by zero'); return C((a.re*b.re+a.im*b.im)/d,(a.im*b.re-a.re*b.im)/d); };
  const cAbs = a => Math.hypot(a.re,a.im);
  const cLog = a => C(Math.log(cAbs(a)),Math.atan2(a.im,a.re));
  const cExp = a => { const e=Math.exp(a.re); return C(e*Math.cos(a.im),e*Math.sin(a.im)); };
  const cPow = (a,b) => cExp(cMul(b,cLog(a)));
  const cSqrt = a => { const r=cAbs(a); const re=Math.sqrt(Math.max(0,(r+a.re)/2)); const im=Math.sign(a.im||1)*Math.sqrt(Math.max(0,(r-a.re)/2)); return C(re,im); };
  const cSin = a => C(Math.sin(a.re)*Math.cosh(a.im),Math.cos(a.re)*Math.sinh(a.im));
  const cCos = a => C(Math.cos(a.re)*Math.cosh(a.im),-Math.sin(a.re)*Math.sinh(a.im));
  const cTan = a => cDiv(cSin(a),cCos(a));
  const cAsin = z => { const iz=C(-z.im,z.re);const root=cSqrt(cSub(C(1),cMul(z,z)));const w=cLog(cAdd(iz,root));return C(w.im,-w.re); };
  const cAcos = z => { const a=cAsin(z);return C(Math.PI/2-a.re,-a.im); };
  const cAtan = z => { const iz=C(-z.im,z.re);const a=cLog(cSub(C(1),iz));const b=cLog(cAdd(C(1),iz));const d=cSub(a,b);return C(-d.im/2,d.re/2); };
  const cAsinh = z => cLog(cAdd(z,cSqrt(cAdd(cMul(z,z),C(1)))));
  const cAcosh = z => cLog(cAdd(z,cMul(cSqrt(cAdd(z,C(1))),cSqrt(cSub(z,C(1))))));
  const cAtanh = z => cMul(C(.5),cLog(cDiv(cAdd(C(1),z),cSub(C(1),z))));
  const cSinh = z => cMul(C(.5),cSub(cExp(z),cExp(C(-z.re,-z.im))));
  const cCosh = z => cMul(C(.5),cAdd(cExp(z),cExp(C(-z.re,-z.im))));
  const cTanh = z => cDiv(cSinh(z),cCosh(z));
  const add = (a,b) => { if(isComplex(a)||isComplex(b)) return cAdd(toComplex(a),toComplex(b)); if(isRat(a)&&isRat(b)) return a.add(b); return toNumber(a)+toNumber(b); };
  const sub = (a,b) => { if(isComplex(a)||isComplex(b)) return cSub(toComplex(a),toComplex(b)); if(isRat(a)&&isRat(b)) return a.sub(b); return toNumber(a)-toNumber(b); };
  const mul = (a,b) => { if(isComplex(a)||isComplex(b)) return cMul(toComplex(a),toComplex(b)); if(isRat(a)&&isRat(b)) return a.mul(b); return toNumber(a)*toNumber(b); };
  const div = (a,b) => { if(isComplex(a)||isComplex(b)) return cDiv(toComplex(a),toComplex(b)); if(isRat(a)&&isRat(b)) return a.div(b); if(toNumber(b)===0) throw new Error('Division by zero'); return toNumber(a)/toNumber(b); };
  const power = (a,b) => {
    if (isComplex(a)||isComplex(b)) { const z=cPow(toComplex(a),toComplex(b)); return Math.abs(z.im)<1e-13?z.re:z; }
    if (isRat(a)&&isRat(b)&&b.d===1n&&b.n>=-1000n&&b.n<=1000n) return a.pow(b.n);
    if (isRat(a)&&isRat(b)&&a.n<0n&&b.d%2n===1n) { const mag=Math.pow(-a.toNumber(),b.toNumber()); return b.n%2n===0n?mag:-mag; }
    const av=toNumber(a),bv=toNumber(b);if(av<0&&!Number.isInteger(bv)) { const z=cPow(C(av),C(bv));return Math.abs(z.im)<1e-13?z.re:z; }
    return Math.pow(av,bv);
  };

  function tokenize(input) {
    const s = String(input).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,'');
    const out=[]; let i=0;
    while(i<s.length){ const ch=s[i]; if(/\s/.test(ch)){i++;continue;}
      const rest=s.slice(i); const num=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
      if(num){out.push({type:'number',value:num[0]});i+=num[0].length;continue;}
      const id=rest.match(/^[A-Za-z_][A-Za-z_0-9]*/);
      if(id){out.push({type:'id',value:id[0]});i+=id[0].length;continue;}
      if('+-*/%^!(),='.includes(ch)){out.push({type:ch,value:ch});i++;continue;}
      throw new Error(`Unexpected character: ${ch}`);
    }
    // Implicit multiplication: 2pi, 3(4+1), (a)(b), 2x. Keep f(x) as a call.
    const expanded=[];
    for(let k=0;k<out.length;k++){
      const a=out[k],b=out[k+1]; expanded.push(a);
      if(!b)continue;
      const left = a.type==='number'||a.type==='id'||a.type===')'||a.type==='!';
      const right = b.type==='number'||b.type==='id'||b.type==='(';
      const functionCall = a.type==='id'&&b.type==='(';
      if(left&&right&&!functionCall) expanded.push({type:'*',value:'*'});
    }
    return expanded;
  }

  class Parser {
    constructor(tokens){this.tokens=tokens;this.i=0;}
    peek(){return this.tokens[this.i];}
    take(){return this.tokens[this.i++];}
    expect(type){const t=this.take();if(!t||t.type!==type)throw new Error(`Expected ${type}`);return t;}
    parse(){const node=this.expression(0);if(this.peek())throw new Error(`Unexpected token: ${this.peek().value}`);return node;}
    expression(min){let left=this.prefix();
      while(this.peek()){
        const t=this.peek();
        if(t.type==='!'){if(7<min)break;this.take();left={type:'call',name:'factorial',args:[left]};continue;}
        if(!['+','-','*','/','%','^'].includes(t.type))break;
        const prec= t.type==='+'||t.type==='-'?2:t.type==='*'||t.type==='/'||t.type==='%'?3:5;
        if(prec<min)break;this.take();const right=this.expression(prec+(t.type==='^'?0:1));left={type:'binary',op:t.type,left,right};
      }
      return left;
    }
    prefix(){const t=this.take();if(!t)throw new Error('Expression is empty');
      if(t.type==='number')return {type:'number',value:t.value};
      if(t.type==='+'||t.type==='-')return {type:'unary',op:t.type,arg:this.expression(4)};
      if(t.type==='('){const n=this.expression(0);this.expect(')');return n;}
      if(t.type==='id'){
        if(this.peek()?.type==='('){this.take();const args=[];if(this.peek()?.type!==')'){do{args.push(this.expression(0));if(this.peek()?.type!==',')break;this.take();}while(true);}this.expect(')');return {type:'call',name:t.value.toLowerCase(),args};}
        return {type:'variable',name:t.value};
      }
      throw new Error(`Unexpected token: ${t.value}`);
    }
  }
  const parse = s => new Parser(tokenize(s)).parse();

  function factorial(n){n=toNumber(n);if(!Number.isInteger(n)||n<0||n>170)throw new Error('Factorial requires an integer from 0 to 170 in this preview');let r=1;for(let i=2;i<=n;i++)r*=i;return r;}
  function callFunction(name,args,ctx){
    const a=args[0],x=toNumber(a),ang=ctx.angleMode==='DEG'?Math.PI/180:1;
    const unary={
      sin:v=>isComplex(v)?cSin(C(toComplex(v).re*ang,toComplex(v).im)):Math.sin(toNumber(v)*ang),
      cos:v=>isComplex(v)?cCos(C(toComplex(v).re*ang,toComplex(v).im)):Math.cos(toNumber(v)*ang),
      tan:v=>isComplex(v)?cTan(C(toComplex(v).re*ang,toComplex(v).im)):Math.tan(toNumber(v)*ang),
      asin:v=>{const x=toNumber(v);const r=isComplex(v)||Math.abs(x)>1?cAsin(toComplex(v)):Math.asin(x);return ctx.angleMode==='DEG'?(isComplex(r)?C(r.re*180/Math.PI,r.im):r*180/Math.PI):r;},
      acos:v=>{const x=toNumber(v);const r=isComplex(v)||Math.abs(x)>1?cAcos(toComplex(v)):Math.acos(x);return ctx.angleMode==='DEG'?(isComplex(r)?C(r.re*180/Math.PI,r.im):r*180/Math.PI):r;},
      atan:v=>{const r=isComplex(v)?cAtan(toComplex(v)):Math.atan(toNumber(v));return ctx.angleMode==='DEG'?(isComplex(r)?C(r.re*180/Math.PI,r.im):r*180/Math.PI):r;},
      sinh:v=>isComplex(v)?cSinh(toComplex(v)):Math.sinh(toNumber(v)),cosh:v=>isComplex(v)?cCosh(toComplex(v)):Math.cosh(toNumber(v)),tanh:v=>isComplex(v)?cTanh(toComplex(v)):Math.tanh(toNumber(v)),
      asinh:v=>isComplex(v)?cAsinh(toComplex(v)):Math.asinh(toNumber(v)),acosh:v=>isComplex(v)?cAcosh(toComplex(v)):Math.acosh(toNumber(v)),atanh:v=>isComplex(v)?cAtanh(toComplex(v)):Math.atanh(toNumber(v)),
      sqrt:v=>isComplex(v)?cSqrt(toComplex(v)):toNumber(v)<0?C(0,Math.sqrt(-toNumber(v))):Math.sqrt(toNumber(v)),
      cbrt:v=>Math.cbrt(toNumber(v)),abs:v=>isComplex(v)?cAbs(v):Math.abs(toNumber(v)),
      log:v=>isComplex(v)||toNumber(v)<0?cMul(cLog(toComplex(v)),C(1/Math.LN10)):Math.log10(toNumber(v)),ln:v=>isComplex(v)||toNumber(v)<0?cLog(toComplex(v)):Math.log(toNumber(v)),
      exp:v=>isComplex(v)?cExp(v):Math.exp(toNumber(v)),floor:v=>Math.floor(toNumber(v)),ceil:v=>Math.ceil(toNumber(v)),round:v=>Math.round(toNumber(v)),
      sign:v=>Math.sign(toNumber(v)),factorial:v=>factorial(v),deg:v=>toNumber(v)*180/Math.PI,rad:v=>toNumber(v)*Math.PI/180,sec:v=>1/Math.cos(toNumber(v)*ang),csc:v=>1/Math.sin(toNumber(v)*ang),cot:v=>1/Math.tan(toNumber(v)*ang),percent:v=>div(v,new Rational(100n))
    };
    if(name==='min'||name==='max'){if(!args.length)throw new Error(`${name} requires values`);const vals=args.map(toNumber);return name==='min'?Math.min(...vals):Math.max(...vals);}
    if(name==='pow'){if(args.length!==2)throw new Error('pow requires two arguments');return power(args[0],args[1]);}
    if(name==='nthroot'){if(args.length!==2)throw new Error('nthroot requires two arguments');return power(args[0],div(new Rational(1n),args[1]));}
    if(name==='log2'){if(args.length!==1)throw new Error('log2 requires one argument');return isComplex(args[0])?cMul(cLog(toComplex(args[0])),C(1/Math.LN2)):Math.log2(toNumber(args[0]));}
    if(name==='log10'){if(args.length!==1)throw new Error('log10 requires one argument');return isComplex(args[0])?cMul(cLog(toComplex(args[0])),C(1/Math.LN10)):Math.log10(toNumber(args[0]));}
    if(name==='gcd'||name==='lcm'){if(args.length!==2||!args.every(isRat)||args.some(v=>v.d!==1n))throw new Error(`${name} requires two integers`);const g=gcd(args[0].n,args[1].n);return new Rational(name==='gcd'?g:(args[0].n/g*args[1].n<0n?-(args[0].n/g*args[1].n):args[0].n/g*args[1].n));}
    if(name==='atan2'){if(args.length!==2)throw new Error('atan2 requires two arguments');const r=Math.atan2(toNumber(args[0]),toNumber(args[1]));return ctx.angleMode==='DEG'?r*180/Math.PI:r;}
    if(name==='mod'){if(args.length!==2)throw new Error('mod requires two arguments');if(isRat(args[0])&&isRat(args[1])){const q=(args[0].n*args[1].d)/(args[0].d*args[1].n);return args[0].sub(args[1].mul(new Rational(q)));}return toNumber(args[0])%toNumber(args[1]);}
    if(name==='comb'||name==='ncr'){const n=toNumber(args[0]),r=toNumber(args[1]);if(!Number.isInteger(n)||!Number.isInteger(r)||r<0||n<r||n>170)throw new Error('comb requires integers n ≥ r ≥ 0');let v=1;for(let i=1;i<=r;i++)v=v*(n-r+i)/i;return v;}
    if(name==='perm'||name==='npr'){const n=toNumber(args[0]),r=toNumber(args[1]);if(!Number.isInteger(n)||!Number.isInteger(r)||r<0||n<r||n>170)throw new Error('perm requires integers n ≥ r ≥ 0');let v=1;for(let i=0;i<r;i++)v*=n-i;return v;}
    if(!unary[name])throw new Error(`Unknown function: ${name}`);if(args.length!==1)throw new Error(`${name} requires one argument`);
    const result=unary[name](a);if(typeof result==='number'&&!Number.isFinite(result))throw new Error('Result is outside the real domain');return result;
  }
  function evaluateAst(node,ctx){
    switch(node.type){
      case 'number':return Rational.fromDecimal(node.value);
      case 'variable':{const k=node.name.toLowerCase();if(k==='pi'||k==='π')return Math.PI;if(k==='e')return Math.E;if(k==='tau')return Math.PI*2;if(k==='i')return C(0,1);if(k==='ans')return ctx.ans??new Rational(0n);if(Object.prototype.hasOwnProperty.call(ctx.vars,k))return ctx.vars[k];throw new Error(`Unknown variable: ${node.name}`);}
      case 'unary':{const v=evaluateAst(node.arg,ctx);return node.op==='-'?mul(new Rational(-1n),v):v;}
      case 'binary':{const a=evaluateAst(node.left,ctx),b=evaluateAst(node.right,ctx);switch(node.op){case '+':return add(a,b);case '-':return sub(a,b);case '*':return mul(a,b);case '/':return div(a,b);case '%':return isRat(a)&&isRat(b)?new Rational(a.n*b.d%(a.d*b.n),a.d*b.d):toNumber(a)%toNumber(b);case '^':return power(a,b);}}
      case 'call':return callFunction(node.name,node.args.map(x=>evaluateAst(x,ctx)),ctx);
      default:throw new Error('Invalid expression node');
    }
  }
  function rationalDecimal(v, places=30){
    if(v.d===1n)return v.n.toString();
    const negative=v.n<0n;const n=negative?-v.n:v.n;const d=v.d;const digitsWanted=Math.max(8,Math.min(100,places));
    let exponent=n.toString().length-d.toString().length;
    if(exponent>=0){if(n<d*(10n**BigInt(exponent)))exponent--;}
    else if(n*(10n**BigInt(-exponent))<d)exponent--;
    const shift=digitsWanted-1-exponent;const numerator=shift>=0?n*(10n**BigInt(shift)):n;const denominator=shift>=0?d:d*(10n**BigInt(-shift));
    let q=numerator/denominator;const rem=numerator%denominator;if(rem*2n>=denominator)q++;
    if(q>=10n**BigInt(digitsWanted)){q/=10n;exponent++;}
    const digits=q.toString().padStart(digitsWanted,'0');let out;
    if(exponent < -6 || exponent >= 16){const tail=digits.slice(1).replace(/0+$/,'');out=digits[0]+(tail?'.'+tail:'')+'e'+exponent;}
    else if(exponent>=0){const split=exponent+1;const whole=digits.slice(0,split)+(split>digits.length?'0'.repeat(split-digits.length):'');const frac=digits.slice(split).replace(/0+$/,'');out=whole+(frac?'.'+frac:'');}
    else {const frac=('0'.repeat(-exponent-1)+digits).replace(/0+$/,'');out='0.'+frac;}
    return (negative?'-':'')+out;
  }
  function formatValue(v,precision=30,thousands=true){
    if(isComplex(v)){const re=formatValue(v.re,Math.min(precision,15),thousands),im=formatValue(Math.abs(v.im),Math.min(precision,15),thousands);if(Math.abs(v.im)<1e-13)return re;return `${Math.abs(v.re)<1e-13?'':re+(v.im>=0?' + ':' − ')}${im}i`;}
    if(isRat(v)){const dec=rationalDecimal(v,precision);return groupNumber(dec,thousands);}
    if(typeof v==='number'){
      if(Number.isNaN(v))return 'NaN';if(!Number.isFinite(v))return v>0?'∞':'−∞';
      let s=Number(v).toPrecision(Math.max(1,Math.min(precision,15)));s=s.replace(/(?:\.0+|(?:(\.\d*?)0+))($|e)/,'$1$2');s=s.replace('e+','e');return groupNumber(s,thousands);
    }
    return String(v);
  }
  function groupNumber(s,enabled){if(!enabled)return s;const parts=s.split(/e/i);let [a,b]=parts[0].split('.');const sign=a.startsWith('-')?'−':'';a=a.replace(/^[-+]/,'');a=a.replace(/\B(?=(\d{3})+(?!\d))/g,',');return sign+a+(b!==undefined?'.'+b:'')+(parts[1]?'e'+parts[1]:'');}
  function evaluate(expression,ctx={}){
    const context={vars:ctx.vars||{},angleMode:ctx.angleMode||'DEG',ans:ctx.ans};
    const ast=parse(expression);const value=evaluateAst(ast,context);if(typeof value==='number'&&!Number.isFinite(value))throw new Error('Result is not finite');return {ast,value,formatted:formatValue(value,ctx.precision||30,ctx.thousands!==false),exact:isRat(value)?value.toString():null};
  }

  // Symbolic AST helpers (a deliberately small, explicit rule set; no eval/Function).
  const N=n=>({type:'number',value:String(n)}), V=name=>({type:'variable',name}), B=(op,left,right)=>({type:'binary',op,left,right}), F=(name,...args)=>({type:'call',name,args});
  const zero=n=>n?.type==='number'&&Number(n.value)===0, one=n=>n?.type==='number'&&Number(n.value)===1;
  function simplify(n){
    if(n.type==='unary'){n.arg=simplify(n.arg);if(n.arg.type==='number')return N(n.op==='-'?-Number(n.arg.value):Number(n.arg.value));if(n.op==='-'&&n.arg.type==='unary'&&n.arg.op==='-')return n.arg.arg;return n;}
    if(n.type==='binary'){
      n.left=simplify(n.left);n.right=simplify(n.right);const a=n.left,b=n.right;
      if(a.type==='number'&&b.type==='number'){
        const x=Number(a.value),y=Number(b.value);let z;
        if(n.op==='+')z=x+y;else if(n.op==='-')z=x-y;else if(n.op==='*')z=x*y;else if(n.op==='/')z=y===0?NaN:x/y;else if(n.op==='^')z=Math.pow(x,y);
        if(Number.isFinite(z))return N(Number(z.toPrecision(14)));
      }
      if(n.op==='+'){if(zero(a))return b;if(zero(b))return a;}
      if(n.op==='-'){if(zero(b))return a;if(zero(a))return {type:'unary',op:'-',arg:b};}
      if(n.op==='*'){if(zero(a)||zero(b))return N(0);if(one(a))return b;if(one(b))return a;if(a.type==='number'&&b.type==='binary'&&b.op==='*'&&b.left.type==='number')return simplify(B('*',N(Number(a.value)*Number(b.left.value)),b.right));if(b.type==='number'&&a.type==='binary'&&a.op==='*'&&a.left.type==='number')return simplify(B('*',N(Number(b.value)*Number(a.left.value)),a.right));}
      if(n.op==='/'){if(zero(a))return N(0);if(one(b))return a;}
      if(n.op==='^'){if(zero(b))return N(1);if(one(b))return a;if(one(a))return N(1);}
      return n;
    }
    if(n.type==='call')n.args=n.args.map(simplify);return n;
  }
  function derivative(n,v='x'){
    if(n.type==='number')return N(0);
    if(n.type==='variable')return N(n.name.toLowerCase()===v.toLowerCase()?1:0);
    if(n.type==='unary')return n.op==='-'?{type:'unary',op:'-',arg:derivative(n.arg,v)}:derivative(n.arg,v);
    if(n.type==='binary'){
      const a=n.left,b=n.right,da=derivative(a,v),db=derivative(b,v);
      if(n.op==='+')return B('+',da,db);if(n.op==='-')return B('-',da,db);
      if(n.op==='*')return B('+',B('*',da,b),B('*',a,db));
      if(n.op==='/')return B('/',B('-',B('*',da,b),B('*',a,db)),B('^',b,N(2)));
      if(n.op==='^'&&b.type==='number')return B('*',B('*',b,B('^',a,N(Number(b.value)-1))),da);
      if(n.op==='^')return B('*',B('^',a,b),B('+',B('*',db,F('ln',a)),B('*',b,B('/',da,a))));
    }
    if(n.type==='call'){const a=n.args[0],da=derivative(a,v);switch(n.name){case 'sin':return B('*',F('cos',a),da);case 'cos':return B('*',{type:'unary',op:'-',arg:F('sin',a)},da);case 'tan':return B('*',B('/',N(1),B('^',F('cos',a),N(2))),da);case 'ln':return B('/',da,a);case 'log':return B('/',da,B('*',a,N(Math.LN10)));case 'exp':return B('*',F('exp',a),da);case 'sqrt':return B('/',da,B('*',N(2),F('sqrt',a)));}}
    throw new Error('Differentiation rule is not available for this expression yet.');
  }
  function integrate(n,v='x'){
    if(n.type==='number')return B('*',n,V(v));
    if(n.type==='variable')return n.name.toLowerCase()===v.toLowerCase()?B('/',B('^',V(v),N(2)),N(2)):B('*',n,V(v));
    if(n.type==='unary'&&n.op==='-')return {type:'unary',op:'-',arg:integrate(n.arg,v)};
    if(n.type==='binary'&&(n.op==='+'||n.op==='-'))return B(n.op,integrate(n.left,v),integrate(n.right,v));
    if(n.type==='binary'&&n.op==='*'){
      if(n.left.type==='number')return B('*',n.left,integrate(n.right,v));
      if(n.right.type==='number')return B('*',n.right,integrate(n.left,v));
    }
    if(n.type==='binary'&&n.op==='^'&&n.left.type==='variable'&&n.left.name.toLowerCase()===v.toLowerCase()&&n.right.type==='number'){
      const p=Number(n.right.value);if(p===-1)return F('ln',F('abs',V(v)));return B('/',B('^',V(v),N(p+1)),N(p+1));
    }
    if(n.type==='call'&&n.args[0]?.type==='variable'&&n.args[0].name.toLowerCase()===v.toLowerCase()){
      if(n.name==='sin')return {type:'unary',op:'-',arg:F('cos',V(v))};if(n.name==='cos')return F('sin',V(v));if(n.name==='exp')return F('exp',V(v));
    }
    throw new Error('This preview supports polynomial terms and basic sin, cos, exp integrals.');
  }
  function printAst(n,parent=0){if(n.type==='number')return n.value;if(n.type==='variable')return n.name;if(n.type==='unary')return n.op+printAst(n.arg,6);if(n.type==='call')return `${n.name}(${n.args.map(x=>printAst(x)).join(', ')})`;if(n.type==='binary'){const p=n.op==='+'||n.op==='-'?1:n.op==='*'||n.op==='/'?2:3;const s=`${printAst(n.left,p)} ${n.op} ${printAst(n.right,p+(n.op==='^'?0:1))}`;return p<parent?`(${s})`:s;}return '?';}
  function numericLimit(ast,a,ctx){const base=Number(a);const steps=[1e-2,1e-3,1e-4,1e-5,1e-6,1e-7];const values=[];for(const e of steps){try{const left=evaluateAst(ast,{...ctx,angleMode:'RAD',vars:{...ctx.vars,x:base-e}});const right=evaluateAst(ast,{...ctx,angleMode:'RAD',vars:{...ctx.vars,x:base+e}});const l=toNumber(left),r=toNumber(right);if(Number.isFinite(l)&&Number.isFinite(r))values.push((l+r)/2);}catch(_){}}
    if(values.length<2)throw new Error('Could not estimate a finite two-sided limit at this point.');const last=values[values.length-1],prev=values[values.length-2];if(Math.abs(last-prev)>1e-2*Math.max(1,Math.abs(last)))return {value:last,stable:false};return {value:last,stable:true};}
  function solveEquation(input,ctx={}){
    const parts=String(input).split('=');if(parts.length>2)throw new Error('Use one equality, for example x^2 - 5*x + 6 = 0');const left=parse(parts[0]),right=parts.length===2?parse(parts[1]):N(0);const ast=B('-',left,right);const c=evaluateAst(ast,{vars:{...(ctx.vars||{}),x:0},angleMode:ctx.angleMode||'DEG'});const p=evaluateAst(ast,{vars:{...(ctx.vars||{}),x:1},angleMode:ctx.angleMode||'DEG'});const m=evaluateAst(ast,{vars:{...(ctx.vars||{}),x:-1},angleMode:ctx.angleMode||'DEG'});const c0=toNumber(c),f1=toNumber(p),fm=toNumber(m);const a=(f1+fm-2*c0)/2,b=(f1-fm)/2;const f2=toNumber(evaluateAst(ast,{vars:{...(ctx.vars||{}),x:2},angleMode:ctx.angleMode||'DEG'}));const predicted=4*a+2*b+c0;if(!Number.isFinite(f2)||Math.abs(f2-predicted)>1e-7*Math.max(1,Math.abs(f2)))throw new Error('This preview solves linear and quadratic equations only.');
    if(Math.abs(a)<1e-12){if(Math.abs(b)<1e-12){if(Math.abs(c0)<1e-12)return {text:'Every real value is a solution (identity).'};return {text:'No solution.'};}return {roots:[-c0/b],text:`x = ${formatValue(-c0/b,ctx.precision||30)}`};}
    const d=b*b-4*a*c0;if(d>=0){const r1=(-b+Math.sqrt(d))/(2*a),r2=(-b-Math.sqrt(d))/(2*a);return {roots:[r1,r2],text:`x₁ = ${formatValue(r1,ctx.precision||30)}\nx₂ = ${formatValue(r2,ctx.precision||30)}`};}
    const im=Math.sqrt(-d)/(2*Math.abs(a)),re=-b/(2*a);return {roots:[C(re,im),C(re,-im)],text:`x₁ = ${formatValue(C(re,im),ctx.precision||30)}\nx₂ = ${formatValue(C(re,-im),ctx.precision||30)}`};
  }

  // Matrix routines use numeric floating-point values; entries are parsed by the same safe expression parser.
  function parseMatrix(source,ctx={}){const rows=String(source).trim().split(/[;\n]+/).map(r=>r.trim()).filter(Boolean).map(r=>r.split(/[,\s]+/).filter(Boolean).map(x=>toNumber(evaluateAst(parse(x),{vars:ctx.vars||{},angleMode:ctx.angleMode||'DEG'}))));if(!rows.length)throw new Error('Matrix is empty');const cols=rows[0].length;if(!cols||rows.some(r=>r.length!==cols))throw new Error('All matrix rows must have the same number of columns');if(rows.some(r=>r.some(x=>!Number.isFinite(x))))throw new Error('Matrix values must be finite real numbers');return rows;}
  function matrixDet(m){if(m.length!==m[0].length)throw new Error('Determinant requires a square matrix');const a=m.map(r=>r.slice());let det=1;for(let i=0;i<a.length;i++){let p=i;for(let j=i+1;j<a.length;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;if(Math.abs(a[p][i])<1e-14)return 0;if(p!==i){[a[p],a[i]]=[a[i],a[p]];det=-det;}const pivot=a[i][i];det*=pivot;for(let j=i+1;j<a.length;j++){const f=a[j][i]/pivot;for(let k=i+1;k<a.length;k++)a[j][k]-=f*a[i][k];}}return det;}
  function matrixInverse(m){if(m.length!==m[0].length)throw new Error('Inverse requires a square matrix');const n=m.length,a=m.map((r,i)=>r.concat(r.map((_,j)=>i===j?1:0)));for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;if(Math.abs(a[p][i])<1e-14)throw new Error('Matrix is singular and has no inverse');[a[p],a[i]]=[a[i],a[p]];const q=a[i][i];for(let k=0;k<2*n;k++)a[i][k]/=q;for(let j=0;j<n;j++)if(j!==i){const f=a[j][i];for(let k=0;k<2*n;k++)a[j][k]-=f*a[i][k];}}return a.map(r=>r.slice(n));}
  function matrixRank(m){const a=m.map(r=>r.slice());let rank=0,row=0;for(let col=0;col<a[0].length&&row<a.length;col++){let p=row;for(let i=row+1;i<a.length;i++)if(Math.abs(a[i][col])>Math.abs(a[p][col]))p=i;if(Math.abs(a[p][col])<1e-12)continue;[a[p],a[row]]=[a[row],a[p]];const q=a[row][col];for(let j=col;j<a[0].length;j++)a[row][j]/=q;for(let i=0;i<a.length;i++)if(i!==row){const f=a[i][col];for(let j=col;j<a[0].length;j++)a[i][j]-=f*a[row][j];}rank++;row++;}return rank;}
  const matrixTranspose=m=>m[0].map((_,i)=>m.map(r=>r[i]));
  function matrixAdd(a,b,sign=1){if(a.length!==b.length||a[0].length!==b[0].length)throw new Error('Matrices must have the same dimensions');return a.map((r,i)=>r.map((v,j)=>v+sign*b[i][j]));}
  function matrixMultiply(a,b){if(a[0].length!==b.length)throw new Error('Columns of A must match rows of B');const bt=matrixTranspose(b);return a.map(r=>bt.map(c=>r.reduce((s,v,i)=>s+v*c[i],0)));}
  const formatMatrix=(m,precision=12)=>m.map(r=>'[ '+r.map(x=>formatValue(x,precision,false)).join('    ')+' ]').join('\n');

  global.CalcEngine={Rational,parse,tokenize,evaluate,formatValue,derivative,integrate,printAst,simplify,numericLimit,solveEquation,parseMatrix,matrixDet,matrixInverse,matrixRank,matrixTranspose,matrixAdd,matrixMultiply,formatMatrix,toNumber,isComplex};
})(window);


