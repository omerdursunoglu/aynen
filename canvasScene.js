/* HTML5 Canvas Pixel-Art Scene for AYNEN SİMÜLATÖR (640x360 logical 16:9) */

class GameCanvasScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = 640;
    this.h = 360;
    this.ctx.imageSmoothingEnabled = false;

    // Optional external facecam image (loaded gracefully only if present)
    this.streamerImg = null;
    this.streamerImgLoaded = false;

    // Animated state
    this.time = 0;
    this.nodTimer = 0;       // > 0 when Betül nods on Aynen
    this.bubbleTimer = 0;    // > 0 when comic speech bubble is shown
    this.bubbleText = "Aynen!";
    this.blinkTimer = 2.5;
    this.isBlinking = false;
    this.shakeTimer = 0;

    // HUD / Game values synced from game.js
    this.hud = {
      gold: 479,
      hp: 100,
      maxHp: 100,
      energy: 262,
      maxEnergy: 270,
      sleep: 75,
      inGameMinutes: 10 * 60 + 1, // 10:01
      dialogueIndex: 0,
      combo: 0
    };

    // Mini in-stream chat overlay items
    this.miniChat = [
      { user: "mert", text: "selam kaptan!" },
      { user: "selin", text: "martılar çok tatlı" },
      { user: "can", text: "unity 6.5 akıyo" }
    ];

    // Seagulls
    this.gulls = [
      { x: 90, y: 58, speed: 22, phase: 0.2, scale: 1 },
      { x: 255, y: 44, speed: 17, phase: 2.1, scale: 0.85 },
      { x: 420, y: 72, speed: 26, phase: 4.0, scale: 1.05 }
    ];

    // Clouds
    this.clouds = [
      { x: 50, y: 36, w: 58, speed: 4.5 },
      { x: 210, y: 48, w: 72, speed: 3.2 },
      { x: 390, y: 34, w: 64, speed: 5.1 }
    ];

    // Fish shadows
    this.fishes = [
      { x: 75, y: 205, vx: 15, len: 14, phase: 0 },
      { x: 180, y: 268, vx: -12, len: 18, phase: 1.7 },
      { x: 350, y: 235, vx: 11, len: 13, phase: 3.1 },
      { x: 430, y: 292, vx: -16, len: 15, phase: 4.6 }
    ];

    // Lily pads & seaweed positions
    this.lilies = [
      { x: 52, y: 176, r: 9, flower: true },
      { x: 70, y: 186, r: 7, flower: false },
      { x: 432, y: 208, r: 10, flower: true },
      { x: 454, y: 220, r: 8, flower: false },
      { x: 112, y: 294, r: 9, flower: false }
    ];

    this.seaweeds = [
      { x: 38, y: 244, phase: 0 },
      { x: 144, y: 175, phase: 1.2 },
      { x: 405, y: 274, phase: 2.4 },
      { x: 462, y: 175, phase: 0.7 }
    ];

    // Floating canvas sparkles
    this.sparkles = [];
  }

  tryLoadStreamerAsset(streamerFile = null) {
    if (!streamerFile) return;
    const img = new Image();
    img.onload = () => {
      this.streamerImg = img;
      this.streamerImgLoaded = true;
    };
    img.src = `./assets/${streamerFile}`;
  }

  triggerAynen(combo = 0) {
    this.nodTimer = 0.36;
    this.bubbleTimer = 0.85;
    const phrases = ["Aynen!", "Aynennn", "Aynen :)", "AYNEN!"];
    this.bubbleText = combo >= 10 ? "AYNENNN!" : phrases[Math.floor(Math.random() * phrases.length)];

    if (combo >= 5) {
      this.shakeTimer = 0.16;
    }

    // Add mini chat line
    const miniVariants = ["aynenn", "aynen!", "aynen hocam", "ayynennn", "AYNEN 🔥"];
    this.pushMiniChat("Betül", miniVariants[Math.floor(Math.random() * miniVariants.length)], true);

    // Spawn pixel sparkles around facecam & boat
    for (let i = 0; i < 6; i++) {
      this.sparkles.push({
        x: 505 + Math.random() * 110,
        y: 34 + Math.random() * 75,
        vx: (Math.random() - 0.5) * 40,
        vy: -18 - Math.random() * 35,
        life: 0.65,
        maxLife: 0.65,
        color: combo >= 10 ? "#ff9900" : "#4ade80"
      });
    }
  }

  pushMiniChat(user, text, isAynen = false) {
    this.miniChat.push({ user, text, isAynen });
    if (this.miniChat.length > 5) {
      this.miniChat.shift();
    }
  }

  update(dt) {
    this.time += dt;

    if (this.nodTimer > 0) this.nodTimer = Math.max(0, this.nodTimer - dt);
    if (this.bubbleTimer > 0) this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // Eye blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (!this.isBlinking) {
        this.isBlinking = true;
        this.blinkTimer = 0.11;
      } else {
        this.isBlinking = false;
        this.blinkTimer = 2.2 + Math.random() * 2.8;
      }
    }

    // Clouds
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > this.w + 30) c.x = -c.w - 20;
    }

    // Seagulls
    for (const g of this.gulls) {
      g.x += g.speed * dt;
      if (g.x > this.w + 24) {
        g.x = -24;
        g.y = 34 + Math.random() * 50;
      }
    }

    // Fish shadows
    for (const f of this.fishes) {
      f.x += f.vx * dt;
      if (f.vx > 0 && f.x > 465) f.x = 15;
      if (f.vx < 0 && f.x < 10) f.x = 465;
    }

    // Sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparkles.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.16) * 2.5;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.drawSkyAndHorizon(ctx);
    this.drawSeaAndDetails(ctx);
    this.drawPierAndPath(ctx);
    this.drawBoatAndCrew(ctx);
    this.drawSeagulls(ctx);

    // HUD & Overlays inside stream
    this.drawSeasonClockHUD(ctx);
    this.drawDialogueAndInventory(ctx);
    this.drawStatusPanel(ctx);
    this.drawMiniChatOverlay(ctx);
    this.drawStreamerFacecam(ctx);
    this.drawSparkles(ctx);

    // Unity 6.5 Editor Top Bar drawn on top
    this.drawUnityTopBar(ctx);

    ctx.restore();
  }

  drawUnityTopBar(ctx) {
    // Dark gray Unity 6 editor strip
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(0, 0, this.w, 22);
    ctx.fillStyle = "#1b1b1b";
    ctx.fillRect(0, 21, this.w, 1);

    // Unity cube badge
    ctx.fillStyle = "#d9d9d9";
    ctx.fillRect(8, 6, 10, 10);
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(11, 9, 4, 4);

    // Project & scene title
    ctx.fillStyle = "#dcdcdc";
    ctx.font = "bold 9px monospace";
    ctx.textBaseline = "middle";
    ctx.fillText("Bootstrap - Hotel Trakia - Unity 6.5", 24, 11);

    // Centered Play / Pause / Step buttons (Active blue Play!)
    const cx = Math.floor(this.w / 2);
    // Play box (active blue)
    ctx.fillStyle = "#24578a";
    ctx.fillRect(cx - 28, 3, 20, 16);
    ctx.strokeStyle = "#4fa3ff";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 27.5, 3.5, 19, 15);
    // Play triangle
    ctx.fillStyle = "#66b8ff";
    ctx.beginPath();
    ctx.moveTo(cx - 21, 6);
    ctx.lineTo(cx - 21, 16);
    ctx.lineTo(cx - 13, 11);
    ctx.closePath();
    ctx.fill();

    // Pause box
    ctx.fillStyle = "#3c3c3c";
    ctx.fillRect(cx - 5, 3, 20, 16);
    ctx.fillStyle = "#4fa3ff";
    ctx.fillRect(cx + 1, 6, 3, 10);
    ctx.fillRect(cx + 6, 6, 3, 10);

    // Step box
    ctx.fillStyle = "#3c3c3c";
    ctx.fillRect(cx + 18, 3, 20, 16);
    ctx.fillStyle = "#bdbdbd";
    ctx.fillRect(cx + 24, 6, 3, 10);
    ctx.fillRect(cx + 29, 7, 4, 8);

    // Right side Unity toolbar pills
    ctx.fillStyle = "#3d3d3d";
    ctx.fillRect(this.w - 92, 4, 38, 14);
    ctx.fillRect(this.w - 48, 4, 40, 14);
    ctx.fillStyle = "#9ecbff";
    ctx.font = "bold 8px monospace";
    ctx.fillText("60 FPS", this.w - 88, 11);
    ctx.fillStyle = "#cfcfcf";
    ctx.fillText("URP 2D", this.w - 45, 11);
  }

  drawSkyAndHorizon(ctx) {
    // Banded pixel coastal sky
    const bands = [
      { y: 22, h: 24, c: "#6dc1e3" },
      { y: 46, h: 26, c: "#88d2ec" },
      { y: 72, h: 26, c: "#a4e1f4" },
      { y: 98, h: 24, c: "#c1eef8" }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, this.w, b.h);
    }

    // Distant cozy pixel hills on the far right horizon
    ctx.fillStyle = "#5aa48c";
    ctx.fillRect(440, 104, 200, 18);
    ctx.fillRect(465, 96, 140, 10);
    ctx.fillStyle = "#70b99c";
    ctx.fillRect(510, 90, 90, 14);

    // Pixel clouds
    for (const c of this.clouds) {
      const cx = Math.floor(c.x);
      const cy = Math.floor(c.y);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.fillRect(cx, cy, c.w, 10);
      ctx.fillRect(cx + 8, cy - 6, c.w - 18, 6);
      ctx.fillRect(cx + 18, cy - 10, c.w - 38, 4);
      ctx.fillStyle = "rgba(220,242,250,0.85)";
      ctx.fillRect(cx + 4, cy + 8, c.w - 8, 3);
    }
  }

  drawSeaAndDetails(ctx) {
    // Deep-to-shallow sea gradient bands
    ctx.fillStyle = "#2274a5";
    ctx.fillRect(0, 122, this.w, 42);
    ctx.fillStyle = "#2985ba";
    ctx.fillRect(0, 164, this.w, 66);
    ctx.fillStyle = "#3195cc";
    ctx.fillRect(0, 230, this.w, 72);
    ctx.fillStyle = "#257db0";
    ctx.fillRect(0, 302, this.w, 58);

    // Horizon shimmer line
    ctx.fillStyle = "#76d1f0";
    ctx.fillRect(0, 122, this.w, 2);

    // Swimming fish shadows beneath water
    for (const f of this.fishes) {
      const fx = Math.floor(f.x);
      const fy = Math.floor(f.y + Math.sin(this.time * 2 + f.phase) * 2);
      const dir = f.vx >= 0 ? 1 : -1;
      ctx.fillStyle = "rgba(12, 48, 74, 0.42)";
      ctx.fillRect(fx, fy, f.len, 5);
      ctx.fillRect(fx + (dir > 0 ? 2 : 3), fy - 1, f.len - 5, 7);
      // Tail wag
      const tailWag = Math.sin(this.time * 8 + f.phase) > 0 ? 1 : -1;
      const tailX = dir > 0 ? fx - 4 : fx + f.len;
      ctx.fillRect(tailX, fy + tailWag, 4, 3);
    }

    // Animated pixel wave ripples
    for (let row = 0; row < 10; row++) {
      const wy = 134 + row * 22;
      for (let col = 0; col < 7; col++) {
        const offset = Math.sin(this.time * 2.2 + row * 0.9 + col) * 10;
        const wx = ((col * 95 + row * 37 + offset) % 480 + 480) % 480;
        ctx.fillStyle = row % 2 === 0 ? "rgba(155, 226, 255, 0.36)" : "rgba(255, 255, 255, 0.24)";
        ctx.fillRect(Math.floor(wx), wy, 18, 2);
      }
    }

    // Swaying green seaweed patches
    for (const sw of this.seaweeds) {
      const sway = Math.round(Math.sin(this.time * 2.5 + sw.phase) * 2);
      ctx.fillStyle = "#1f7a4c";
      ctx.fillRect(sw.x, sw.y, 4, 14);
      ctx.fillRect(sw.x + sway, sw.y - 6, 4, 8);
      ctx.fillStyle = "#2fa868";
      ctx.fillRect(sw.x + 5, sw.y + 2, 3, 12);
      ctx.fillRect(sw.x + 5 - sway, sw.y - 4, 3, 8);
    }

    // Lily pads (nilüferler)
    for (const lp of this.lilies) {
      const bob = Math.round(Math.sin(this.time * 1.8 + lp.x) * 1);
      const lx = lp.x;
      const ly = lp.y + bob;
      ctx.fillStyle = "#2b8a3e";
      ctx.fillRect(lx - lp.r, ly - 4, lp.r * 2, 8);
      ctx.fillRect(lx - lp.r + 3, ly - 6, lp.r * 2 - 6, 12);
      ctx.fillStyle = "#40c057";
      ctx.fillRect(lx - lp.r + 2, ly - 4, lp.r * 2 - 5, 5);
      // Notch
      ctx.fillStyle = "#2985ba";
      ctx.fillRect(lx + 1, ly - 1, lp.r - 1, 2);

      if (lp.flower) {
        ctx.fillStyle = "#ff85c0";
        ctx.fillRect(lx - 3, ly - 6, 6, 4);
        ctx.fillStyle = "#fff0f6";
        ctx.fillRect(lx - 1, ly - 7, 3, 3);
      }
    }
  }

  drawPierAndPath(ctx) {
    // Grassy dirt path on right side (x: 475..640, y: 120..360)
    // Shore foam
    ctx.fillStyle = "#b8ecff";
    ctx.fillRect(472, 126, 6, 180);

    // Grass bank
    ctx.fillStyle = "#4c9a3c";
    ctx.fillRect(478, 124, 162, 236);
    ctx.fillStyle = "#62b54d";
    ctx.fillRect(482, 128, 154, 180);

    // Cozy dirt path curving through grass
    ctx.fillStyle = "#b98952";
    ctx.fillRect(490, 186, 150, 34);
    ctx.fillRect(545, 145, 52, 75);
    ctx.fillStyle = "#cca06a";
    ctx.fillRect(496, 192, 140, 20);

    // Pixel pebbles & grass tufts
    ctx.fillStyle = "#3a7d2c";
    const tufts = [
      [500, 142], [528, 165], [608, 155], [512, 240], [568, 250], [610, 230]
    ];
    for (const [tx, ty] of tufts) {
      ctx.fillRect(tx, ty, 6, 4);
      ctx.fillRect(tx + 2, ty - 2, 2, 2);
    }

    // Bushes & wildflowers
    const bushes = [[512, 134], [602, 136], [520, 230]];
    for (const [bx, by] of bushes) {
      ctx.fillStyle = "#2d6a27";
      ctx.fillRect(bx, by, 22, 14);
      ctx.fillStyle = "#48993b";
      ctx.fillRect(bx + 2, by - 4, 18, 12);
      ctx.fillStyle = "#ffec99";
      ctx.fillRect(bx + 5, by + 2, 2, 2);
      ctx.fillStyle = "#ff8787";
      ctx.fillRect(bx + 13, by + 4, 2, 2);
    }

    // Wooden Pier extending left from the shore into the sea (x: 374..495, y: 184..220)
    // Pilings in water
    const pilings = [382, 418, 454, 484];
    for (const px of pilings) {
      ctx.fillStyle = "#4a2c15";
      ctx.fillRect(px, 198, 7, 30);
      ctx.fillStyle = "#2c6b8c";
      ctx.fillRect(px - 1, 224, 9, 2); // water ring
    }

    // Pier deck shadow
    ctx.fillStyle = "#5c361a";
    ctx.fillRect(374, 212, 122, 6);

    // Pier wooden planks
    for (let x = 374; x < 494; x += 10) {
      ctx.fillStyle = x % 20 === 0 ? "#9c6234" : "#8c562c";
      ctx.fillRect(x, 186, 9, 26);
      ctx.fillStyle = "#b47844";
      ctx.fillRect(x + 1, 187, 7, 22);
      // Nail dots
      ctx.fillStyle = "#4a2c15";
      ctx.fillRect(x + 3, 189, 2, 2);
      ctx.fillRect(x + 3, 205, 2, 2);
    }

    // Mooring posts & lantern on pier
    ctx.fillStyle = "#5e3618";
    ctx.fillRect(376, 174, 8, 16);
    ctx.fillRect(442, 174, 8, 16);
    ctx.fillStyle = "#c98b52";
    ctx.fillRect(377, 172, 6, 4);
    ctx.fillRect(443, 172, 6, 4);

    // Cozy warm pier lantern
    ctx.fillStyle = "#3b2210";
    ctx.fillRect(486, 162, 4, 24);
    ctx.fillRect(479, 162, 10, 3);
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(478, 165, 6, 7);
    ctx.fillStyle = "rgba(255, 220, 90, 0.25)";
    ctx.fillRect(473, 160, 16, 17);
  }

  drawBoatAndCrew(ctx) {
    const bobY = Math.sin(this.time * 2.1) * 3;
    const tilt = Math.sin(this.time * 1.4) * 0.025;

    ctx.save();
    ctx.translate(232, 212 + bobY);
    ctx.rotate(tilt);

    // Water shadow under hull
    ctx.fillStyle = "rgba(10, 42, 66, 0.4)";
    ctx.fillRect(-108, 22, 216, 10);

    // --- Whale tail ornament on stern (left side) ---
    ctx.fillStyle = "#3f7ea3";
    ctx.fillRect(-118, -10, 14, 18);
    ctx.fillStyle = "#5fa8d3";
    ctx.fillRect(-126, -18, 14, 10);
    ctx.fillRect(-126, 2, 14, 10);
    ctx.fillStyle = "#bfe6ff";
    ctx.fillRect(-122, -16, 8, 5);
    ctx.fillRect(-122, 4, 8, 5);

    // --- Mermaid figurehead on bow/prow (right side) ---
    // Tail
    ctx.fillStyle = "#20c997";
    ctx.fillRect(102, 0, 12, 8);
    ctx.fillRect(108, 6, 10, 6);
    // Torso & head
    ctx.fillStyle = "#ffcca8";
    ctx.fillRect(100, -14, 8, 14);
    ctx.fillStyle = "#ff85c0"; // hair
    ctx.fillRect(98, -16, 10, 7);
    ctx.fillRect(96, -11, 5, 8);

    // --- Wooden Boat Hull ---
    // Upper deck rim
    ctx.fillStyle = "#5e3419";
    ctx.fillRect(-102, -4, 204, 10);
    // Main hull body
    ctx.fillStyle = "#8a4f26";
    ctx.fillRect(-98, 6, 196, 18);
    ctx.fillStyle = "#a86434";
    ctx.fillRect(-92, 6, 184, 10);
    // Bottom dark plank & waterline foam
    ctx.fillStyle = "#4d2912";
    ctx.fillRect(-86, 20, 172, 6);
    ctx.fillStyle = "rgba(220, 248, 255, 0.7)";
    ctx.fillRect(-94, 25, 188, 2);

    // --- Nameplate "DENİZ KIZI" on hull ---
    ctx.fillStyle = "#2b160a";
    ctx.fillRect(-46, 8, 92, 13);
    ctx.strokeStyle = "#e8b954";
    ctx.lineWidth = 1;
    ctx.strokeRect(-45.5, 8.5, 91, 12);
    ctx.fillStyle = "#ffe082";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DENİZ KIZI", 0, 15);
    ctx.textAlign = "left";

    // --- Crew inside the boat ---
    // 1) Passenger character (left)
    ctx.fillStyle = "#339af0"; // jacket
    ctx.fillRect(-52, -26, 14, 22);
    ctx.fillStyle = "#ffcca8"; // face
    ctx.fillRect(-50, -37, 10, 11);
    ctx.fillStyle = "#d9480f"; // beanie / hair
    ctx.fillRect(-51, -41, 12, 6);
    ctx.fillStyle = "#111"; // eyes
    ctx.fillRect(-45, -33, 2, 2);
    ctx.fillRect(-42, -33, 2, 2);

    // 2) Tolunay Kaptan with white captain hat (center-right)
    // Coat
    ctx.fillStyle = "#1c3f6e";
    ctx.fillRect(14, -29, 18, 25);
    // Gold buttons
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(22, -23, 2, 2);
    ctx.fillRect(22, -17, 2, 2);
    // Beard & Face
    ctx.fillStyle = "#ffcca8";
    ctx.fillRect(17, -41, 12, 12);
    ctx.fillStyle = "#5c3c24"; // beard
    ctx.fillRect(17, -34, 12, 6);
    ctx.fillStyle = "#111";
    ctx.fillRect(20, -37, 2, 2);
    ctx.fillRect(25, -37, 2, 2);
    // White Captain's Hat
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(15, -47, 16, 6);
    ctx.fillRect(17, -50, 12, 3);
    ctx.fillStyle = "#1b263b"; // visor
    ctx.fillRect(17, -42, 14, 2);
    ctx.fillStyle = "#ffd43b"; // hat anchor emblem
    ctx.fillRect(22, -46, 3, 3);

    // Steering wheel post
    ctx.fillStyle = "#4a2c15";
    ctx.fillRect(36, -24, 4, 20);
    ctx.fillStyle = "#704220";
    ctx.fillRect(33, -27, 10, 10);

    // --- Awning Poles ---
    ctx.fillStyle = "#734222";
    ctx.fillRect(-74, -56, 4, 52);
    ctx.fillRect(66, -56, 4, 52);

    // --- Blue-and-white striped awning (mavi-beyaz çizgili tente) ---
    const stripeW = 12;
    for (let sx = -82; sx < 78; sx += stripeW) {
      const isBlue = Math.floor((sx + 82) / stripeW) % 2 === 0;
      ctx.fillStyle = isBlue ? "#1c7ed6" : "#f8f9fa";
      ctx.fillRect(sx, -64, stripeW, 13);
      // Scalloped bottom trim
      ctx.fillStyle = isBlue ? "#1864ab" : "#dee2e6";
      ctx.fillRect(sx + 1, -51, stripeW - 2, 4);
    }

    // --- Colorful fluttering pennant flags on top ---
    const flagColors = ["#ff4d4f", "#ffd43b", "#40c057", "#ff85c0", "#339af0", "#ff922b"];
    ctx.fillStyle = "#333";
    ctx.fillRect(-76, -72, 150, 1);
    for (let i = 0; i < 10; i++) {
      const fx = -70 + i * 14;
      const flutter = Math.round(Math.sin(this.time * 6 + i * 0.9) * 1.5);
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.fillRect(fx, -71, 7, 5 + (flutter > 0 ? 1 : 0));
      ctx.fillRect(fx + 2, -66, 3, 3);
    }

    ctx.restore();
  }

  drawSeagulls(ctx) {
    for (const g of this.gulls) {
      const flap = Math.sin(this.time * 9 + g.phase);
      const gx = Math.floor(g.x);
      const gy = Math.floor(g.y + Math.sin(this.time * 2 + g.phase) * 4);
      const s = g.scale;

      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(s, s);

      // White gull body
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-5, 0, 10, 3);
      // Beak
      ctx.fillStyle = "#ffa94d";
      ctx.fillRect(5, 1, 3, 2);

      // Wings
      ctx.fillStyle = "#f1f3f5";
      if (flap > 0.2) {
        // Wings up
        ctx.fillRect(-8, -4, 5, 3);
        ctx.fillRect(-4, -2, 4, 2);
        ctx.fillRect(1, -2, 4, 2);
        ctx.fillRect(3, -4, 5, 3);
      } else if (flap < -0.2) {
        // Wings down
        ctx.fillRect(-8, 3, 5, 3);
        ctx.fillRect(-4, 2, 4, 2);
        ctx.fillRect(1, 2, 4, 2);
        ctx.fillRect(3, 3, 5, 3);
      } else {
        // Glide
        ctx.fillRect(-10, 0, 20, 2);
      }

      ctx.restore();
    }
  }

  drawSeasonClockHUD(ctx) {
    const totalMins = Math.floor(this.hud.inGameMinutes);
    const hrs = Math.floor(totalMins / 60) % 24;
    const mins = totalMins % 60;
    const hh = String(hrs).padStart(2, "0");
    const mm = String(mins).padStart(2, "0");
    const text = `İlkbahar 1 • 1. Yıl • ${hh}:${mm}`;

    ctx.fillStyle = "rgba(42, 27, 16, 0.86)";
    ctx.fillRect(8, 28, 178, 20);
    ctx.strokeStyle = "#a67542";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8.5, 28.5, 177, 19);

    ctx.fillStyle = "#ffec99";
    ctx.font = "bold 9px monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 15, 38);
  }

  drawMiniChatOverlay(ctx) {
    // Semi-transparent mini chat in bottom-left of broadcast
    const boxX = 8;
    const boxY = 266;
    const boxW = 148;
    const boxH = 86;

    ctx.fillStyle = "rgba(12, 14, 18, 0.62)";
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    ctx.font = "bold 8px sans-serif";
    ctx.textBaseline = "top";

    const lines = this.miniChat;
    for (let i = 0; i < lines.length; i++) {
      const item = lines[i];
      const ly = boxY + 6 + i * 15;
      ctx.fillStyle = item.isAynen ? "#ff922b" : "#74c0fc";
      const prefix = `${item.user}: `;
      ctx.fillText(prefix, boxX + 6, ly);
      const pw = ctx.measureText(prefix).width;
      ctx.fillStyle = item.isAynen ? "#ffe066" : "#f1f3f5";
      ctx.fillText(item.text.slice(0, 18), boxX + 6 + pw, ly);
    }
  }

  drawDialogueAndInventory(ctx) {
    // Bottom-center semi-transparent black dialogue box
    const dx = 166;
    const dy = 268;
    const dw = 294;
    const dh = 46;

    ctx.fillStyle = "rgba(10, 10, 14, 0.8)";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx + 0.5, dy + 0.5, dw - 1, dh - 1);

    const dialogues = window.AYNEN_DATA ? window.AYNEN_DATA.captainDialogues : [
      'Tolunay Kaptan: "Martılar geldi! Simidin olsaydı onlara atardın."'
    ];
    const line = dialogues[this.hud.dialogueIndex % dialogues.length];

    // Word-wrap line nicely in 2 lines
    ctx.fillStyle = "#f8f9fa";
    ctx.font = "bold 9px sans-serif";
    ctx.textBaseline = "top";
    const words = line.split(" ");
    let row1 = "";
    let row2 = "";
    for (const w of words) {
      if ((row1 + " " + w).trim().length <= 46 && row2 === "") {
        row1 = (row1 + " " + w).trim();
      } else {
        row2 = (row2 + " " + w).trim();
      }
    }
    ctx.fillText(row1, dx + 10, dy + 9);
    if (row2) ctx.fillText(row2, dx + 10, dy + 23);

    // Small pixel inventory bar directly underneath
    const slots = 6;
    const slotSize = 24;
    const gap = 4;
    const totalW = slots * slotSize + (slots - 1) * gap;
    const startX = dx + Math.floor((dw - totalW) / 2);
    const iy = dy + dh + 5;

    for (let i = 0; i < slots; i++) {
      const sx = startX + i * (slotSize + gap);
      ctx.fillStyle = i === 0 ? "rgba(85, 55, 28, 0.94)" : "rgba(42, 28, 18, 0.9)";
      ctx.fillRect(sx, iy, slotSize, slotSize);
      ctx.strokeStyle = i === 0 ? "#ffd43b" : "#8c5c32";
      ctx.lineWidth = i === 0 ? 1.5 : 1;
      ctx.strokeRect(sx + 0.5, iy + 0.5, slotSize - 1, slotSize - 1);

      // Cute pixel item icons inside slots
      if (i === 0) {
        // Simit!
        ctx.fillStyle = "#d9822b";
        ctx.fillRect(sx + 6, iy + 6, 12, 12);
        ctx.fillStyle = "#3a2515";
        ctx.fillRect(sx + 10, iy + 10, 4, 4);
      } else if (i === 1) {
        // Fishing rod
        ctx.fillStyle = "#a67542";
        ctx.fillRect(sx + 5, iy + 15, 12, 2);
        ctx.fillRect(sx + 15, iy + 7, 2, 10);
        ctx.fillStyle = "#74c0fc";
        ctx.fillRect(sx + 17, iy + 12, 2, 6);
      } else if (i === 2) {
        // Coffee mug
        ctx.fillStyle = "#f1f3f5";
        ctx.fillRect(sx + 7, iy + 9, 9, 10);
        ctx.fillStyle = "#6f4e37";
        ctx.fillRect(sx + 8, iy + 9, 7, 3);
      } else if (i === 3) {
        // Fish
        ctx.fillStyle = "#4dabf7";
        ctx.fillRect(sx + 6, iy + 10, 10, 5);
        ctx.fillRect(sx + 16, iy + 9, 3, 7);
      }
    }
  }

  drawStatusPanel(ctx) {
    // Bottom-right dark-brown pixel-framed status panel
    const px = 472;
    const py = 266;
    const pw = 160;
    const ph = 86;

    ctx.fillStyle = "#3a2314";
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = "#4f311d";
    ctx.fillRect(px + 3, py + 3, pw - 6, ph - 6);
    ctx.strokeStyle = "#b5824c";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);

    // Gold coin + amount
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(px + 10, py + 9, 10, 10);
    ctx.fillStyle = "#f08c00";
    ctx.fillRect(px + 13, py + 11, 4, 6);
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 10px monospace";
    ctx.textBaseline = "top";
    ctx.fillText(`${this.hud.gold} altın`, px + 25, py + 9);

    // Bars helper
    const drawBar = (label, valText, ratio, y, fillCol) => {
      ctx.fillStyle = "#f8e8d4";
      ctx.font = "bold 8px monospace";
      ctx.fillText(label, px + 10, y);

      ctx.textAlign = "right";
      ctx.fillText(valText, px + pw - 10, y);
      ctx.textAlign = "left";

      const bx = px + 10;
      const by = y + 10;
      const bw = pw - 20;
      const bh = 7;
      ctx.fillStyle = "#22140b";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = fillCol;
      ctx.fillRect(bx + 1, by + 1, Math.max(0, Math.floor((bw - 2) * Math.min(1, Math.max(0, ratio)))), bh - 2);
    };

    drawBar("CAN", `${this.hud.hp}/${this.hud.maxHp}`, this.hud.hp / this.hud.maxHp, py + 24, "#e03131");
    drawBar("ENERJİ", `${this.hud.energy}/${this.hud.maxEnergy}`, this.hud.energy / this.hud.maxEnergy, py + 44, "#2f9e44");
    drawBar("UYKU", `%${Math.round(this.hud.sleep)}`, this.hud.sleep / 100, py + 64, "#845ef7");
  }

  drawStreamerFacecam(ctx) {
    const fx = 502;
    const fy = 30;
    const fw = 128;
    const fh = 94;

    const isSpeaking = this.nodTimer > 0;

    // Green mic speaking ring around facecam when Aynen is pressed
    if (isSpeaking) {
      const pulse = 0.55 + Math.sin(this.time * 35) * 0.25;
      ctx.strokeStyle = `rgba(46, 204, 113, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(fx - 3, fy - 3, fw + 6, fh + 6);
    }

    // Facecam frame
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    if (this.streamerImgLoaded && this.streamerImg) {
      // Bounce/tilt animation for custom PNG
      const nodProg = this.nodTimer > 0 ? Math.sin((this.nodTimer / 0.36) * Math.PI) : 0;
      ctx.save();
      ctx.translate(fx + fw / 2, fy + fh / 2);
      ctx.rotate(nodProg * 0.08);
      const sc = 1 + nodProg * 0.08;
      ctx.scale(sc, sc);
      ctx.drawImage(this.streamerImg, -fw / 2, -fh / 2, fw, fh);
      ctx.restore();
    } else {
      // Stylized cozy streamer room background
      ctx.fillStyle = "#1d182b";
      ctx.fillRect(fx, fy, fw, fh);
      // Warm RGB wall strip
      ctx.fillStyle = "#5f3dc4";
      ctx.fillRect(fx + 6, fy + 10, 3, 56);
      ctx.fillStyle = "#ff6b6b";
      ctx.fillRect(fx + fw - 12, fy + 12, 6, 36);
      // Poster / shelf
      ctx.fillStyle = "#2b2340";
      ctx.fillRect(fx + 14, fy + 14, 24, 18);
      ctx.fillStyle = "#ffd43b";
      ctx.fillRect(fx + 18, fy + 18, 16, 10);

      // Betül illustration with nod/tilt bounce on Aynen!
      const nodProg = this.nodTimer > 0 ? Math.sin((this.nodTimer / 0.36) * Math.PI * 2) : 0;
      const headBobY = this.nodTimer > 0 ? Math.abs(Math.sin((this.nodTimer / 0.36) * Math.PI)) * 4 : Math.sin(this.time * 2) * 0.8;
      const headTilt = nodProg * 0.07;

      ctx.save();
      ctx.translate(fx + fw / 2 + 4, fy + fh - 14 + headBobY);
      ctx.rotate(headTilt);

      // Orange t-shirt (turuncu tişört)
      ctx.fillStyle = "#ff6b1a";
      ctx.fillRect(-30, -14, 60, 32);
      ctx.fillStyle = "#d9480f";
      ctx.fillRect(-10, -14, 20, 6); // collar shadow

      // Neck
      ctx.fillStyle = "#f3c19d";
      ctx.fillRect(-7, -22, 14, 10);

      // Back hair (dark hair)
      ctx.fillStyle = "#1e161d";
      ctx.fillRect(-24, -56, 48, 46);

      // Face
      ctx.fillStyle = "#ffd5b8";
      ctx.fillRect(-17, -50, 34, 30);

      // Rosy cheeks
      ctx.fillStyle = "rgba(255, 107, 107, 0.35)";
      ctx.fillRect(-14, -33, 6, 3);
      ctx.fillRect(8, -33, 6, 3);

      // Eyes (blinking)
      if (this.isBlinking) {
        ctx.fillStyle = "#2b1d24";
        ctx.fillRect(-11, -37, 6, 2);
        ctx.fillRect(5, -37, 6, 2);
      } else {
        ctx.fillStyle = "#2b1d24";
        ctx.fillRect(-10, -39, 4, 5);
        ctx.fillRect(6, -39, 4, 5);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-9, -39, 2, 2);
        ctx.fillRect(7, -39, 2, 2);
      }

      // Mouth (opens when saying Aynen!)
      if (isSpeaking) {
        ctx.fillStyle = "#8a2b34";
        ctx.fillRect(-5, -28, 10, 5);
        ctx.fillStyle = "#ff8585";
        ctx.fillRect(-3, -25, 6, 2);
      } else {
        ctx.fillStyle = "#b55a5a";
        ctx.fillRect(-4, -27, 8, 2);
      }

      // Bangs / kaküllü koyu saç
      ctx.fillStyle = "#261b24";
      ctx.fillRect(-19, -56, 38, 12);
      ctx.fillRect(-16, -46, 8, 4);
      ctx.fillRect(-4, -46, 9, 4);
      ctx.fillRect(8, -46, 8, 4);

      // Gaming headset & mic
      ctx.fillStyle = "#2f3542";
      ctx.fillRect(-21, -46, 5, 16);
      ctx.fillRect(16, -46, 5, 16);
      ctx.fillStyle = isSpeaking ? "#2ecc71" : "#ff6b1a";
      ctx.fillRect(-21, -42, 3, 8);
      // Mic boom
      ctx.fillStyle = "#181c24";
      ctx.fillRect(-19, -30, 12, 2);
      ctx.fillStyle = isSpeaking ? "#4ade80" : "#555";
      ctx.fillRect(-9, -31, 4, 4);

      ctx.restore();
    }

    // Facecam corner badge
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(fx + 4, fy + fh - 15, 44, 12);
    ctx.fillStyle = isSpeaking ? "#4ade80" : "#fff";
    ctx.font = "bold 8px monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(isSpeaking ? "● AYNEN" : "Betül", fx + 8, fy + fh - 9);

    ctx.restore();

    // Outer border
    ctx.strokeStyle = isSpeaking ? "#2ecc71" : "#444";
    ctx.lineWidth = 2;
    ctx.strokeRect(fx, fy, fw, fh);

    // Comic Speech Bubble next to facecam!
    if (this.bubbleTimer > 0) {
      const bx = fx - 72;
      const by = fy + 18;
      const bw = 66;
      const bh = 26;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      // Speech tail pointing right toward facecam
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx + bw - 1, by + 9, 7, 6);
      ctx.fillStyle = "#111111";
      ctx.fillRect(bx + bw, by + 7, 7, 2);
      ctx.fillRect(bx + bw, by + 15, 7, 2);

      ctx.fillStyle = "#111111";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.bubbleText, bx + bw / 2, by + bh / 2);
      ctx.textAlign = "left";
    }
  }

  drawSparkles(ctx) {
    for (const s of this.sparkles) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 4, 4);
    }
    ctx.globalAlpha = 1;
  }
}

window.GameCanvasScene = GameCanvasScene;
