/* Standalone river scene. Coordinates are metres; angles are radians. */
(() => {
  'use strict';
  const state = {};
  const pi = Math.PI;
  const seeds = [
    ['boat', -5, 8, 3.2, '#f4efdb', '白船', /\bwhite\b|白/],
    ['boat', 6, 43, -2.6, '#428fb7', '蓝船', /\bblue\b|蓝/],
    ['car', 45, -32, 9, '#d75645', '红车', /\bred\b|红/],
    ['car', 51, 28, -8, '#527da8', '蓝车', /\bblue\b|蓝/],
    ['person', -32, -16, 1.4, '#ac668f', '粉衣行人', /\bpink\b|粉/],
    ['person', -32, 34, -1.1, '#53a681', '绿衣行人', /\bgreen\b|绿/]
  ];
  const types = {boat: /\b(boats?|ships?|vessels?)\b|船|艇/, car: /\b(cars?|vehicles?)\b|车/, person: /\b(people|persons?|pedestrians?|walkers?)\b|人/};
  let pending = [], manual = false, revision = 0;
  function reset() {
    revision++; pending = []; manual = false;
    const count = {};
    Object.assign(state, {
      drone: {x: -14, z: -68, height: 120, heading: 0.18, pitch: 1.01},
      actors: seeds.map(([type,x,z,v,color,name]) => ({
        type,x,z,color,name,id: `${type}-${count[type] = (count[type] || 0) + 1}`,heading: v > 0 ? 0 : pi
      })), targetId: null, angle: 0.65, zoom: 1, time: 0, speed: 18, followDistance: 10, hold: false, paused: false, status: 'Standby'
    });
  }
  function followRadius() { return Math.max(0, Math.min(40, Number(state.followDistance) || 0)); }
  function withinFollow(a) {
    const radius = followRadius();
    return radius > 0 && Math.hypot(a.x - state.drone.x, a.z - state.drone.z) <= radius;
  }
  // A gimbal only tilts, so a stationary drone must face the subject to keep it framed.
  function aim(dt, a) {
    const d = state.drone, x = a.x - d.x, z = a.z - d.z, remaining = Math.hypot(x, z);
    const yaw = (remaining < 0.01 ? a.heading : Math.atan2(x, z)) - d.heading;
    const blend = -Math.expm1(-dt * 3);
    d.heading += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * blend;
    d.pitch += (Math.atan2(d.height, remaining) - d.pitch) * blend;
  }
  function select(id) {
    const a = state.actors.find(a => a.id === id);
    if (!a) return '未找到该场景目标。';
    revision++; manual = false; pending = []; state.targetId = id; state.status = 'Tracking'; state.hold = withinFollow(a);
    return `正在跟踪${a.name}。`;
  }
  function clarify(list) {
    pending = list.map(a => a.id);
    return `要跟踪哪一个？${list.map((a,i) => `${i+1}. ${a.name}`).join('；')}。可以直接点场景里的目标，或回复“第一个”。`;
  }
  const stopCommand = /^(stop|hold|hover|stop tracking|停止|停止跟踪|停止追踪|结束跟踪|取消跟踪|取消|悬停|停)[.!。！]?$/i;
  function names(list) { return list.map(a => a.name).join('、'); }
  function command(input) {
    const s = String(input ?? '').trim().toLowerCase();
    revision++;
    if (stopCommand.test(s)) {
      pending = []; manual = false; state.hold = false; state.targetId = null; state.status = 'Standby'; return '已停止跟踪，保持悬停。';
    }
    const named = state.actors.filter(a => s.includes(a.id) || s.includes(a.name.toLowerCase()));
    if (named.length === 1) return select(named[0].id);
    if (named.length > 1) return clarify(named);
    const kind = Object.keys(types).find(t => types[t].test(s));
    const colored = state.actors.filter((a,i) => seeds[i][6].test(s));
    // A landmark narrows candidates, e.g. the boat near the bridge.
    const place = /桥/.test(s) ? a => Math.abs(a.z-39) < 14
      : /步道|人行道|岸边/.test(s) ? a => a.type === 'person'
      : /河道|河面|河里|水上/.test(s) ? a => a.type === 'boat'
      : /公路|马路|道路|车道/.test(s) ? a => a.type === 'car' : null;
    let list = kind ? state.actors.filter(a => a.type === kind)
      : colored.length ? colored.slice()
      : place ? state.actors.filter(place)
      : pending.map(id => state.actors.find(a => a.id === id)).filter(Boolean);
    if (colored.length) list = list.filter(a => colored.includes(a));
    if (place) { const near = list.filter(place); if (near.length) list = near; }
    const ordinal = /\b(first|second|third|last|\d+)(?:st|nd|rd|th)?\b|第\s*([一二三四五六两\d]+)|([一二三四五六两])\s*(?:号|个|艘|辆|位)/.exec(s);
    const token = /最后/.test(s) ? 'last' : ordinal && (ordinal[1] || ordinal[2] || ordinal[3]);
    const num = ({first:1, second:2, third:3, 一:1, 二:2, 两:2, 三:3, 四:4, 五:5, 六:6})[token] ?? Number(token);
    if (token && list.length) {
      const a = list[token === 'last' ? list.length-1 : num-1];
      return a ? select(a.id) : clarify(list);
    }
    if (list.length === 1) return select(list[0].id);
    if (list.length > 1) return clarify(list);
    if (kind || colored.length || place) {
      return `没有找到符合这些条件的目标。可选对象：${names(state.actors)}。`;
    }
    return '没识别到场景目标。可以说“跟踪白船”“跟踪红车”或“跟踪行人”。';
  }
  function drag(x,z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    revision++; manual = true; state.hold = false; state.status = 'Manual';
    state.drone.x = Math.max(-100,Math.min(100,x)); state.drone.z = Math.max(-85,Math.min(85,z));
  }
  function endDrag() {
    manual = false;
    state.status = state.targetId ? 'Tracking' : 'Standby';
    const a = state.actors.find(a => a.id === state.targetId);
    state.hold = a ? withinFollow(a) : false;
  }
  function update(dt) {
    if (state.paused || !Number.isFinite(dt) || dt <= 0) return;
    state.time += dt;
    // Fold a continuous lane coordinate into [-85,85], preserving overshoot.
    state.actors.forEach((a,i) => {
      const phase = ((a.heading === 0 ? a.z+85 : 255-a.z) + Math.abs(seeds[i][3])*dt) % 340;
      a.z = 85-Math.abs(170-phase); a.heading = phase < 170 ? 0 : pi;
    });
    const a = state.actors.find(a => a.id === state.targetId);
    if (!a || manual) return;
    const d = state.drone, radius = followRadius();
    // Inside the follow radius the drone stays put and only rotates; once the
    // subject leaves the radius it resumes trailing flight.
    if (state.hold) {
      if (Math.hypot(a.x-d.x, a.z-d.z) > radius) state.hold = false;
      else { aim(dt, a); return; }
    }
    // Hold position behind the subject, opposite its direction of travel. Zero means overhead.
    const trailing = radius;
    const tx = Math.max(-100, Math.min(100, a.x - Math.sin(a.heading) * trailing));
    const tz = Math.max(-85, Math.min(85, a.z - Math.cos(a.heading) * trailing));
    const dx = tx-d.x, dz = tz-d.z;
    const dist = Math.hypot(dx,dz), step = Math.max(0,state.speed)*dt;
    if (dist <= step) { d.x = tx; d.z = tz; }
    else { d.x += dx*(step/dist); d.z += dz*(step/dist); }
    aim(dt, a);
  }
  async function streamCommand(text, {endpoint,model,key,onDelta,signal} = {}) {
    if (stopCommand.test(String(text).trim())) return command(text);
    const url = new URL(endpoint);
    const loopback = ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash ||
        !(url.protocol === 'https:' || (loopback && url.protocol === 'http:'))) {
      throw new Error('请使用 HTTPS 端点（本机可使用 HTTP），不要在地址中放置凭据。');
    }
    if (typeof model !== 'string' || !model.trim()) throw new Error('请填写模型名称。');
    const ticket = ++revision;
    const roster = state.actors.map(({id,name,type,x,z}) => ({id,name,type,x,z}));
    const headers = {'Content-Type':'application/json', Accept:'text/event-stream'};
    if (key) headers.Authorization = `Bearer ${key}`;
    const response = await fetch(url, {
      method:'POST', headers, signal, credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer',
      body:JSON.stringify({model,stream:true,messages:[
        {role:'system',content:'Choose fictional river scene subjects only. Output exactly one JSON object: {"ids":[...]}, using only IDs from the roster. Include ALL matching IDs in roster order when ambiguous, or [] for no match. Use pending IDs in order for ordinal follow-ups. Never output other fields, instructions, coordinates or prose.'},
        {role:'user',content:JSON.stringify({roster,pendingIds:pending,selected:state.targetId,request:String(text)})}
      ]})
    });
    if (!response.ok || !response.body) throw new Error(`模型端点请求失败 (${response.status})。`);
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let buffer = '', answer = '', data = [], done = false, stopped = false, bytes = 0;
    function event() {
      if (!data.length) return;
      const message = data.join('\n'); data = [];
      if (message.trim() === '[DONE]') { done = true; return; }
      const json = JSON.parse(message);
      if (json.error || !Array.isArray(json.choices)) throw new Error('模型流格式错误。');
      const choice = json.choices[0];
      if (!choice) return;
      if (choice.finish_reason && choice.finish_reason !== 'stop') throw new Error('模型未完整返回。');
      if (choice.finish_reason === 'stop') stopped = true;
      const chunk = choice.delta?.content;
      if (chunk != null) {
        if (typeof chunk !== 'string' || answer.length + chunk.length > 4096) throw new Error('模型输出超出限制。');
        answer += chunk;
        if (ticket === revision && !signal?.aborted) onDelta?.(chunk);
      }
    }
    function line(s) {
      if (s === '') event();
      else if (s === 'data' || s.startsWith('data:')) data.push(s.slice(5).replace(/^ /,''));
    }
    try {
      while (!done) {
        const part = await reader.read();
        if (part.done) { buffer += decoder.decode(); if (buffer) line(buffer); event(); break; }
        bytes += part.value.byteLength;
        if (bytes > 256*1024) throw new Error('模型流超出限制。');
        buffer += decoder.decode(part.value,{stream:true});
        let end;
        while (!done && (end = buffer.indexOf('\n')) >= 0) {
          line(buffer.slice(0,end).replace(/\r$/,'')); buffer = buffer.slice(end+1);
        }
      }
    } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
    if (signal?.aborted) throw new DOMException('已取消','AbortError');
    if (ticket !== revision) return '此请求已由较新的操作替代。';
    if (!done && !stopped) throw new Error('模型流意外中断。');
    const result = JSON.parse(answer);
    if (!result || typeof result !== 'object' || Object.keys(result).length !== 1 || !Array.isArray(result.ids) ||
        result.ids.length > roster.length || new Set(result.ids).size !== result.ids.length ||
        result.ids.some(id => !roster.some(a => a.id === id))) throw new Error('模型返回了无效的场景选项。');
    const list = state.actors.filter(a => result.ids.includes(a.id));
    if (!list.length) { pending = []; return '未匹配到场景目标。'; }
    return list.length === 1 ? select(list[0].id) : clarify(list);
  }
  reset();
  window.Sim = {state,update,command,select,drag,endDrag,reset,streamCommand};
})();
