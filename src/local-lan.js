// 100% Offline Local Wi-Fi / Hotspot Peer-to-Peer Multiplayer (No Internet Required!)
export function createLocalLAN() {
  let pc = null, dc = null, connected = false, isHost = false;
  let remoteCar = null, onStartRace = null;

  function makePeer() {
    // Empty iceServers = Pure Local LAN / Hotspot Peer-to-Peer without Internet!
    pc = new RTCPeerConnection({ iceServers: Array.of() });
    pc.ondatachannel = e => { dc = e.channel; setupChannel(); };
  }

  function setupChannel() {
    dc.onopen = () => {
      connected = true;
      if (isHost && onStartRace) {
        dc.send(JSON.stringify({ type: 'start' }));
        onStartRace(0);
      }
    };
    dc.onmessage = e => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'start' && onStartRace) onStartRace(1);
        if (msg.type === 'car') remoteCar = msg;
      } catch {}
    };
    dc.onclose = () => { connected = false; remoteCar = null; };
  }

  async function hostRoom(onReadyCode) {
    isHost = true;
    makePeer();
    dc = pc.createDataChannel('bbr_lan', { ordered: false, maxRetransmits: 0 });
    setupChannel();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise(r => {
      if (pc.iceGatheringState === 'complete') return r();
      pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') r(); };
      setTimeout(r, 1200);
    });
    const code = btoa(JSON.stringify(pc.localDescription));
    onReadyCode(code);
  }

  async function joinRoom(hostCode, onAnswerCode) {
    isHost = false;
    makePeer();
    const desc = JSON.parse(atob(hostCode.trim()));
    await pc.setRemoteDescription(desc);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await new Promise(r => {
      if (pc.iceGatheringState === 'complete') return r();
      pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') r(); };
      setTimeout(r, 1200);
    });
    onAnswerCode(btoa(JSON.stringify(pc.localDescription)));
  }

  async function acceptGuest(answerCode) {
    if (!pc) return;
    const desc = JSON.parse(atob(answerCode.trim()));
    await pc.setRemoteDescription(desc);
  }

  function sendCar(pos, yaw, score) {
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'car', id: 'friend', p: pos, yaw, raceScore: score }));
    }
  }

  function openOfflineLobby(startCallback) {
    onStartRace = startCallback;
    const box = document.createElement('div');
    Object.assign(box.style, {
      position: 'fixed', inset: '0', zIndex: '3000', background: 'rgba(10,20,32,0.96)',
      color: '#fff', fontFamily: 'sans-serif', padding: '18px', display: 'flex',
      flexDirection: 'column', gap: '12px', overflowY: 'auto'
    });
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:#00e5ff;">📡 OFFLINE HOTSPOT MULTIPLAYER</h2>
        <button id="lanClose" style="padding:6px 12px;background:#f44336;color:#fff;border:none;border-radius:8px;font-weight:bold;">✕</button>
      </div>
      <p style="margin:0;font-size:13px;color:#b0bec5;">1. Turn ON Mobile Hotspot on Phone 1 (No Internet needed).<br>2. Connect Phone 2 to Phone 1's Wi-Fi Hotspot.</p>
      <div style="display:flex;gap:10px;">
        <button id="btnHost" style="flex:1;padding:12px;background:#ff9800;color:#000;font-weight:bold;border:none;border-radius:10px;font-size:15px;">📱 PHONE 1: HOST RACE</button>
        <button id="btnJoin" style="flex:1;padding:12px;background:#00e5ff;color:#000;font-weight:bold;border:none;border-radius:10px;font-size:15px;">📱 PHONE 2: JOIN RACE</button>
      </div>
      <div id="lanBody" style="background:rgba(255,255,255,0.06);padding:12px;border-radius:12px;font-size:14px;"></div>
    `;
    document.body.appendChild(box);
    const body = box.querySelector('#lanBody');
    box.querySelector('#lanClose').onclick = () => box.remove();

    box.querySelector('#btnHost').onclick = () => {
      body.innerHTML = 'Generating Offline Hotspot Code...';
      hostRoom(code => {
        body.innerHTML = `
          <b>Step 1:</b> Copy this Host Code & send to Friend (Bluetooth/Nearby/QR):<br>
          <textarea id="hCode" readonly style="width:100%;height:55px;margin:6px 0;font-size:11px;">${code}</textarea>
          <button id="copyH" style="padding:8px 14px;background:#4caf50;color:#fff;border:none;border-radius:8px;font-weight:bold;">📋 Copy Host Code</button>
          <hr style="border-color:rgba(255,255,255,0.15);margin:12px 0;">
          <b>Step 2:</b> Paste Friend's Reply Code here & press Start:<br>
          <textarea id="gReply" placeholder="Paste Friend's Reply Code..." style="width:100%;height:55px;margin:6px 0;font-size:11px;"></textarea>
          <button id="connectG" style="width:100%;padding:12px;background:#ffeb3b;color:#000;border:none;border-radius:8px;font-weight:bold;font-size:16px;">🏁 START OFFLINE RACE!</button>
        `;
        body.querySelector('#copyH').onclick = () => { navigator.clipboard?.writeText(code); body.querySelector('#copyH').textContent = '✅ Copied!'; };
        body.querySelector('#connectG').onclick = async () => {
          await acceptGuest(body.querySelector('#gReply').value);
          box.remove();
        };
      });
    };

    box.querySelector('#btnJoin').onclick = () => {
      body.innerHTML = `
        <b>Step 1:</b> Paste Host Code from Phone 1:<br>
        <textarea id="inHost" placeholder="Paste Host Code here..." style="width:100%;height:55px;margin:6px 0;font-size:11px;"></textarea>
        <button id="genReply" style="padding:10px 14px;background:#00e5ff;color:#000;border:none;border-radius:8px;font-weight:bold;">Generate Reply Code</button>
        <div id="replyBox" style="margin-top:10px;"></div>
      `;
      body.querySelector('#genReply').onclick = () => {
        joinRoom(body.querySelector('#inHost').value, ans => {
          body.querySelector('#replyBox').innerHTML = `
            <b>Step 2:</b> Copy this Reply Code & send back to Phone 1:<br>
            <textarea readonly style="width:100%;height:55px;margin:6px 0;font-size:11px;">${ans}</textarea>
            <button id="copyA" style="padding:8px 14px;background:#4caf50;color:#fff;border:none;border-radius:8px;font-weight:bold;">📋 Copy Reply Code</button>
          `;
          body.querySelector('#copyA').onclick = () => { navigator.clipboard?.writeText(ans); body.querySelector('#copyA').textContent = '✅ Copied! Waiting for Host...'; };
        });
      };
    };
  }

  return {
    openOfflineLobby,
    sendCar,
    getRemoteRacers: () => (connected && remoteCar) ? Array.of(remoteCar) : Array.of(),
    isConnected: () => connected
  };
}
