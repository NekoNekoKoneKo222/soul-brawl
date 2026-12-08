const sansJson = {
    "id": "sans",
    "name": "サンズ",
    "role": "回避・遠距離型",
    "hp": 1000,
    "speed": 9.2,
    "radius": 0.72,
    "accentColor": "#38e8ff",
    "maxAmmo": 3,
    "reloadTime": 1.05,
    "basicCooldown": 0.34,
    "dodgeCooldown": 2.2,
    "sprite": {
        "path": "characters/sans/sprite.png",
        "fallbackColor": "#38e8ff",
        "walkFrames": [
            "characters/sans/walk1.png",
            "characters/sans/walk2.png"
        ],
        "attackFrame": "characters/sans/attack.png"
    },
    "basicAttack": {
        "name": "ボーンバラージ",
        "desc": "3本の骨弾を扇状に発射しKRを付与",
        "kind": "bone",
        "count": 3,
        "spreadAngle": 0.18,
        "speed": 23,
        "damage": 220,
        "ttl": 0.72,
        "color": "#ffffff",
        "pierce": false,
        "decayOnHit": true,
        "sfx": "bone"
    },
    "special": {
        "name": "ショートワープ",
        "desc": "照準方向へ瞬時に短距離テレポート",
        "type": "teleport",
        "cooldown": 4.5,
        "distance": 6.8,
        "color": "#38e8ff",
        "sfx": "warp"
    },
    "ultimate": {
        "name": "ガスターブラスター",
        "desc": "2連レーザー＋水色ソウル弾幕",
        "pattern": "fan",
        "kind": "laser",
        "count": 2,
        "spreadAngle": 0.14,
        "speed": 34,
        "damage": 480,
        "ttl": 0.55,
        "color": "#38e8ff",
        "pierce": true,
        "soulApply": "cyan",
        "triggersBulletHell": true,
        "decayOnHit": true,
        "sfx": "ult"
    },
    "passive": {
        "name": "回避＆KR",
        "desc": "スタミナ消費で自動回避・継続ダメージ付与",
        "type": "stamina_dodge",
        "value": 32
    },
    "act": {
        "name": "ジョーク",
        "desc": "軽妙なジョークで相手の戦意を削る",
        "cooldown": 4.0,
        "resolveDamage": 32
    }
};
const papyrusJson = {
    "id": "papyrus",
    "name": "パピルス",
    "role": "拘束型",
    "hp": 4800,
    "speed": 8.4,
    "radius": 0.8,
    "accentColor": "#ff5244",
    "maxAmmo": 3,
    "reloadTime": 1.25,
    "basicCooldown": 0.38,
    "dodgeCooldown": 2.8,
    "sprite": {
        "path": "characters/papyrus/sprite.png",
        "fallbackColor": "#ff5244",
        "walkFrames": [
            "characters/papyrus/walk1.png",
            "characters/papyrus/walk2.png"
        ],
        "attackFrame": "characters/papyrus/attack.png"
    },
    "basicAttack": {
        "name": "ボーンボレー",
        "desc": "貫通力のある骨弾を高速連続発射",
        "kind": "bone",
        "count": 2,
        "spreadAngle": 0.08,
        "speed": 21,
        "damage": 310,
        "ttl": 0.76,
        "color": "#ffe4e4",
        "pierce": true,
        "decayOnHit": false,
        "sfx": "bone"
    },
    "special": {
        "name": "ボーンウォール",
        "desc": "弾と移動を遮る骨の壁を前方に生成",
        "type": "wall",
        "cooldown": 6.5,
        "distance": 3.8,
        "wallWidth": 5.2,
        "wallDepth": 1.1,
        "wallTtl": 5.5,
        "color": "#ffffff",
        "sfx": "bone"
    },
    "ultimate": {
        "name": "ブルーグラビティ",
        "desc": "周囲の敵を青ソウル化し重力弾幕を誘発",
        "pattern": "ring",
        "kind": "bone",
        "count": 8,
        "spreadAngle": 0,
        "speed": 16,
        "damage": 420,
        "ttl": 0.65,
        "color": "#3278ff",
        "pierce": true,
        "soulApply": "blue",
        "triggersBulletHell": true,
        "sfx": "ult"
    },
    "passive": {
        "name": "熱血説得",
        "desc": "ACTによる戦意減少効果が+40%上昇",
        "type": "act_boost",
        "value": 1.4
    },
    "act": {
        "name": "説得",
        "desc": "情熱的な説得で相手の戦意を大きく下げる",
        "cooldown": 3.6,
        "resolveDamage": 34
    }
};
const undyneJson = {
    "id": "undyne",
    "name": "アンダイン",
    "role": "近中距離攻撃型",
    "hp": 6500,
    "speed": 8.8,
    "radius": 0.82,
    "accentColor": "#28a8ff",
    "maxAmmo": 3,
    "reloadTime": 1.15,
    "basicCooldown": 0.36,
    "dodgeCooldown": 2.6,
    "sprite": {
        "path": "characters/undyne/sprite.png",
        "fallbackColor": "#28a8ff",
        "walkFrames": [
            "characters/undyne/walk1.png",
            "characters/undyne/walk2.png"
        ],
        "attackFrame": "characters/undyne/attack.png"
    },
    "basicAttack": {
        "name": "アクアスピア",
        "desc": "高威力の魔法の槍を鋭く投擲",
        "kind": "spear",
        "count": 1,
        "spreadAngle": 0,
        "speed": 25,
        "damage": 620,
        "ttl": 0.65,
        "color": "#38e8ff",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "spear"
    },
    "special": {
        "name": "スピアチャージ",
        "desc": "槍を構えて高速突進し敵を吹き飛ばす",
        "type": "dash",
        "cooldown": 5.5,
        "distance": 26,
        "damage": 720,
        "color": "#28a8ff",
        "sfx": "dodge"
    },
    "ultimate": {
        "name": "スピアレイン",
        "desc": "周囲から槍を乱射し緑ソウル弾幕を誘発",
        "pattern": "fan",
        "kind": "spear",
        "count": 5,
        "spreadAngle": 0.22,
        "speed": 24,
        "damage": 520,
        "ttl": 0.72,
        "color": "#2cff60",
        "pierce": false,
        "soulApply": "green",
        "triggersBulletHell": true,
        "sfx": "ult"
    },
    "passive": {
        "name": "不屈の闘志",
        "desc": "残りHPが少ないほど攻撃・リロード速度上昇",
        "type": "low_hp_haste",
        "value": 0.6
    },
    "act": {
        "name": "挑発",
        "desc": "気迫あふれる挑発で相手の戦意を揺さぶる",
        "cooldown": 4.2,
        "resolveDamage": 32
    }
};
const torielJson = {
    "id": "toriel",
    "name": "トリエル",
    "role": "支援型",
    "hp": 5200,
    "speed": 8.1,
    "radius": 0.82,
    "accentColor": "#ff9422",
    "maxAmmo": 3,
    "reloadTime": 1.3,
    "basicCooldown": 0.42,
    "dodgeCooldown": 2.8,
    "sprite": {
        "path": "characters/toriel/sprite.png",
        "fallbackColor": "#ff9422",
        "walkFrames": [
            "characters/toriel/walk1.png",
            "characters/toriel/walk2.png"
        ],
        "attackFrame": "characters/toriel/attack.png"
    },
    "basicAttack": {
        "name": "フレイムスプレッド",
        "desc": "5発の炎弾を広い扇状に放つ",
        "kind": "fire",
        "count": 5,
        "spreadAngle": 0.18,
        "speed": 18,
        "damage": 260,
        "ttl": 0.75,
        "color": "#ff8822",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "fire"
    },
    "special": {
        "name": "ヒーリングオーラ",
        "desc": "自身と周囲のHPを回復し戦意を落ち着かせる",
        "type": "heal",
        "cooldown": 7.0,
        "healAmount": 950,
        "color": "#2cff60",
        "sfx": "heal"
    },
    "ultimate": {
        "name": "フレイムバリア",
        "desc": "巨大な炎結界を展開しオレンジ弾幕を誘発",
        "pattern": "ring",
        "kind": "fire",
        "count": 12,
        "spreadAngle": 0,
        "speed": 14,
        "damage": 380,
        "ttl": 0.8,
        "color": "#ff9422",
        "pierce": true,
        "soulApply": "orange",
        "triggersBulletHell": true,
        "sfx": "ult"
    },
    "passive": {
        "name": "慈愛の炎",
        "desc": "HP50%以下への回復量が+50%増加",
        "type": "low_hp_heal",
        "value": 1.5
    },
    "act": {
        "name": "なだめる",
        "desc": "優しい語りかけで敵の戦意を穏やかに下げる",
        "cooldown": 3.8,
        "resolveDamage": 34
    }
};
const floweyJson = {
    "id": "flowey",
    "name": "フラウィ",
    "role": "トラップ型",
    "hp": 3200,
    "speed": 8.9,
    "radius": 0.72,
    "accentColor": "#ffe600",
    "maxAmmo": 4,
    "reloadTime": 1.0,
    "basicCooldown": 0.28,
    "dodgeCooldown": 2.4,
    "sprite": {
        "path": "characters/flowey/sprite.png",
        "fallbackColor": "#ffe600",
        "walkFrames": [
            "characters/flowey/walk1.png",
            "characters/flowey/walk2.png"
        ],
        "attackFrame": "characters/flowey/attack.png"
    },
    "basicAttack": {
        "name": "友情の粒",
        "desc": "友情の粒を2発発射",
        "kind": "seed",
        "count": 2,
        "spreadAngle": 0.1,
        "speed": 24,
        "damage": 200,
        "ttl": 0.7,
        "color": "#ffe600",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "seed"
    },
    "special": {
        "name": "ヴァインスネア",
        "desc": "地面からツタを出し敵を拘束＋紫ソウル付与",
        "type": "snare",
        "cooldown": 6.0,
        "damage": 420,
        "snareDuration": 2.0,
        "soulApply": "purple",
        "color": "#44dd55",
        "sfx": "seed"
    },
    "ultimate": {
        "name": "ペタルサークル",
        "desc": "円形弾幕で包囲し黄ソウル弾幕を誘発",
        "pattern": "ring",
        "kind": "petal",
        "count": 14,
        "spreadAngle": 0,
        "speed": 15,
        "damage": 360,
        "ttl": 0.85,
        "color": "#ffe600",
        "pierce": false,
        "soulApply": "yellow",
        "triggersBulletHell": true,
        "sfx": "ult"
    },
    "passive": {
        "name": "地中ダイブ",
        "desc": "回避時に地中へ潜り無敵状態で高速移動",
        "type": "burrow_dodge",
        "value": 0.85
    },
    "act": {
        "name": "だます",
        "desc": "油断させる言葉で相手の戦意を削ぐ",
        "cooldown": 4.0,
        "resolveDamage": 32
    }
};
const friskJson = {
    "id": "frisk",
    "name": "フリスク",
    "role": "万能・ACT型",
    "hp": 5000,
    "speed": 8.7,
    "radius": 0.82,
    "accentColor": "#f9c950",
    "maxAmmo": 3,
    "reloadTime": 1.3,
    "basicCooldown": 0.42,
    "dodgeCooldown": 2.8,
    "sprite": {
        "path": "characters/frisk/sprite.png",
        "fallbackColor": "#f9c950",
        "walkFrames": [
            "characters/frisk/walk1.png",
            "characters/frisk/walk2.png"
        ],
        "attackFrame": "characters/frisk/attack.png"
    },
    "basicAttack": {
        "name": "ぼう",
        "desc": "短射程の素早い打撃",
        "kind": "bone",
        "count": 1,
        "spreadAngle": 0.14,
        "speed": 18,
        "damage": 680,
        "ttl": 0.34,
        "color": "#ce9c65",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "bone"
    },
    "special": {
        "name": "バタースコッチパイ",
        "desc": "自分のHPを回復",
        "type": "heal",
        "cooldown": 8,
        "healAmount": 1100,
        "color": "#ffdc72",
        "sfx": "heal"
    },
    "ultimate": {
        "name": "ケツイの光",
        "desc": "赤ソウルの回避試練",
        "pattern": "ring",
        "kind": "yellowShot",
        "count": 8,
        "spreadAngle": 0.15,
        "speed": 19,
        "damage": 350,
        "ttl": 0.7,
        "color": "#ff3040",
        "pierce": false,
        "soulApply": "red",
        "triggersBulletHell": true,
        "sfx": "ult",
        "decayOnHit": false
    },
    "passive": {
        "name": "思いやり",
        "desc": "ACTの効果が35%上昇",
        "type": "act_boost",
        "value": 1.35
    },
    "act": {
        "name": "はなす",
        "desc": "相手の戦意を下げる",
        "cooldown": 3.6,
        "resolveDamage": 35
    }
};
const charaJson = {
    "id": "chara",
    "name": "キャラ",
    "role": "近距離ラッシュ型",
    "hp": 4600,
    "speed": 9.0,
    "radius": 0.82,
    "accentColor": "#ef4444",
    "maxAmmo": 3,
    "reloadTime": 1.15,
    "basicCooldown": 0.36,
    "dodgeCooldown": 2.6,
    "sprite": {
        "path": "characters/chara/sprite.png",
        "fallbackColor": "#ef4444",
        "walkFrames": [
            "characters/chara/walk1.png",
            "characters/chara/walk2.png"
        ],
        "attackFrame": "characters/chara/attack.png"
    },
    "basicAttack": {
        "name": "ナイフ斬撃",
        "desc": "短い射程の3連撃",
        "kind": "spear",
        "count": 3,
        "spreadAngle": 0.13,
        "speed": 22,
        "damage": 260,
        "ttl": 0.32,
        "color": "#ff4355",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "spear"
    },
    "special": {
        "name": "赤い突進",
        "desc": "高速で前方に斬撃を飛ばす",
        "type": "dash",
        "cooldown": 5,
        "distance": 29,
        "damage": 650,
        "color": "#ff3040",
        "sfx": "dodge"
    },
    "ultimate": {
        "name": "赤い斬撃",
        "desc": "赤い斬撃の扇状弾幕",
        "pattern": "fan",
        "kind": "spear",
        "count": 7,
        "spreadAngle": 0.15,
        "speed": 25,
        "damage": 390,
        "ttl": 0.55,
        "color": "#ff3040",
        "pierce": false,
        "soulApply": "red",
        "triggersBulletHell": true,
        "sfx": "ult",
        "decayOnHit": false
    },
    "passive": {
        "name": "最後の一撃",
        "desc": "低HP時に攻撃速度上昇",
        "type": "low_hp_haste",
        "value": 0.7
    },
    "act": {
        "name": "にらむ",
        "desc": "相手の戦意を削る",
        "cooldown": 4.3,
        "resolveDamage": 30
    }
};
const asgoreJson = {
    "id": "asgore",
    "name": "アズゴア",
    "role": "重量級・炎型",
    "hp": 7000,
    "speed": 7.6,
    "radius": 0.82,
    "accentColor": "#ffac36",
    "maxAmmo": 3,
    "reloadTime": 1.3,
    "basicCooldown": 0.42,
    "dodgeCooldown": 2.8,
    "sprite": {
        "path": "characters/asgore/sprite.png",
        "fallbackColor": "#ffac36",
        "walkFrames": [
            "characters/asgore/walk1.png",
            "characters/asgore/walk2.png"
        ],
        "attackFrame": "characters/asgore/attack.png"
    },
    "basicAttack": {
        "name": "トライデント",
        "desc": "三叉の魔法弾を撃つ",
        "kind": "spear",
        "count": 3,
        "spreadAngle": 0.16,
        "speed": 19,
        "damage": 310,
        "ttl": 0.7,
        "color": "#ffae43",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "spear"
    },
    "special": {
        "name": "王の炎壁",
        "desc": "前方に遮蔽物を作る",
        "type": "wall",
        "cooldown": 7,
        "distance": 4,
        "wallWidth": 5.6,
        "wallDepth": 1.0,
        "wallTtl": 4.5,
        "color": "#ffac36",
        "sfx": "fire"
    },
    "ultimate": {
        "name": "王の炎",
        "desc": "全方向に炎を広げる",
        "pattern": "ring",
        "kind": "fire",
        "count": 16,
        "spreadAngle": 0.15,
        "speed": 17,
        "damage": 370,
        "ttl": 0.75,
        "color": "#ff982a",
        "pierce": false,
        "soulApply": "orange",
        "triggersBulletHell": true,
        "sfx": "ult",
        "decayOnHit": false
    },
    "passive": {
        "name": "王の意志",
        "desc": "低HP時に攻撃速度上昇",
        "type": "low_hp_haste",
        "value": 0.45
    },
    "act": {
        "name": "語りかける",
        "desc": "戦意を穏やかに下げる",
        "cooldown": 4,
        "resolveDamage": 33
    }
};
const asrielJson = {
    "id": "asriel",
    "name": "アズリエル",
    "role": "広範囲魔法型",
    "hp": 4900,
    "speed": 8.4,
    "radius": 0.72,
    "accentColor": "#d687ff",
    "maxAmmo": 4,
    "reloadTime": 1.0,
    "basicCooldown": 0.28,
    "dodgeCooldown": 2.4,
    "sprite": {
        "path": "characters/asriel/sprite.png",
        "fallbackColor": "#d687ff",
        "walkFrames": [
            "characters/asriel/walk1.png",
            "characters/asriel/walk2.png"
        ],
        "attackFrame": "characters/asriel/attack.png"
    },
    "basicAttack": {
        "name": "スターブレイジング",
        "desc": "星型の魔法弾を広げる",
        "kind": "petal",
        "count": 4,
        "spreadAngle": 0.23,
        "speed": 21,
        "damage": 195,
        "ttl": 0.72,
        "color": "#d687ff",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "petal"
    },
    "special": {
        "name": "ハイパーゴナー",
        "desc": "前方の敵を拘束する魔法",
        "type": "snare",
        "cooldown": 7,
        "damage": 420,
        "snareDuration": 1.6,
        "soulApply": "purple",
        "color": "#c991ff",
        "sfx": "seed"
    },
    "ultimate": {
        "name": "カオスバスター",
        "desc": "星と光の扇形弾幕",
        "pattern": "fan",
        "kind": "laser",
        "count": 3,
        "spreadAngle": 0.15,
        "speed": 27,
        "damage": 460,
        "ttl": 0.6,
        "color": "#f5e3ff",
        "pierce": false,
        "soulApply": "yellow",
        "triggersBulletHell": true,
        "sfx": "ult",
        "decayOnHit": false
    },
    "passive": {
        "name": "希望",
        "desc": "ACTの効果が25%上昇",
        "type": "act_boost",
        "value": 1.25
    },
    "act": {
        "name": "夢を見る",
        "desc": "戦意を下げる",
        "cooldown": 4,
        "resolveDamage": 34
    }
};
const mettatonJson = {
    "id": "mettaton",
    "name": "メタトン EX",
    "role": "射撃・ショー型",
    "hp": 4600,
    "speed": 8.5,
    "radius": 0.72,
    "accentColor": "#ff62b6",
    "maxAmmo": 4,
    "reloadTime": 1.0,
    "basicCooldown": 0.28,
    "dodgeCooldown": 2.4,
    "sprite": {
        "path": "characters/mettaton/sprite.png",
        "fallbackColor": "#ff62b6",
        "walkFrames": [
            "characters/mettaton/walk1.png",
            "characters/mettaton/walk2.png"
        ],
        "attackFrame": "characters/mettaton/attack.png"
    },
    "basicAttack": {
        "name": "ショット",
        "desc": "ピンクのエネルギー弾",
        "kind": "yellowShot",
        "count": 3,
        "spreadAngle": 0.09,
        "speed": 27,
        "damage": 245,
        "ttl": 0.68,
        "color": "#ff62b6",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "yellowShot"
    },
    "special": {
        "name": "スポットライト",
        "desc": "照準の先に拘束光を放つ",
        "type": "snare",
        "cooldown": 6,
        "damage": 380,
        "snareDuration": 1.3,
        "soulApply": "yellow",
        "color": "#ff62b6",
        "sfx": "seed"
    },
    "ultimate": {
        "name": "フィナーレ",
        "desc": "扇状レーザーショー",
        "pattern": "fan",
        "kind": "laser",
        "count": 4,
        "spreadAngle": 0.15,
        "speed": 30,
        "damage": 430,
        "ttl": 0.56,
        "color": "#ff62b6",
        "pierce": false,
        "soulApply": "yellow",
        "triggersBulletHell": true,
        "sfx": "ult",
        "decayOnHit": false
    },
    "passive": {
        "name": "ショータイム",
        "desc": "低HP時に攻撃速度上昇",
        "type": "low_hp_haste",
        "value": 0.5
    },
    "act": {
        "name": "ポーズ",
        "desc": "観客を魅了する",
        "cooldown": 3.8,
        "resolveDamage": 34
    }
};
const gasterJson = {
    "id": "gaster",
    "name": "ガスター",
    "role": "空間・妨害型",
    "hp": 3900,
    "speed": 8.5,
    "radius": 0.72,
    "accentColor": "#a9a8cf",
    "maxAmmo": 3,
    "reloadTime": 1.05,
    "basicCooldown": 0.34,
    "dodgeCooldown": 2.2,
    "sprite": {
        "path": "characters/gaster/sprite.png",
        "fallbackColor": "#a9a8cf",
        "walkFrames": [
            "characters/gaster/walk1.png",
            "characters/gaster/walk2.png"
        ],
        "attackFrame": "characters/gaster/attack.png"
    },
    "basicAttack": {
        "name": "虚空の手",
        "desc": "紫色のエネルギー弾",
        "kind": "petal",
        "count": 3,
        "spreadAngle": 0.18,
        "speed": 22,
        "damage": 240,
        "ttl": 0.8,
        "color": "#aaa0dc",
        "pierce": false,
        "decayOnHit": false,
        "sfx": "petal"
    },
    "special": {
        "name": "空間転移",
        "desc": "前方へ瞬間移動",
        "type": "teleport",
        "cooldown": 5,
        "distance": 7,
        "color": "#aaa0dc",
        "sfx": "warp"
    },
    "ultimate": {
        "name": "VOID",
        "desc": "紫ソウルを誘発する光線",
        "pattern": "fan",
        "kind": "laser",
        "count": 3,
        "spreadAngle": 0.15,
        "speed": 29,
        "damage": 430,
        "ttl": 0.65,
        "color": "#b2a0ff",
        "pierce": false,
        "soulApply": "purple",
        "triggersBulletHell": true,
        "decayOnHit": false,
        "sfx": "ult"
    },
    "passive": {
        "name": "虚空",
        "desc": "回避時に短時間無敵で移動",
        "type": "burrow_dodge",
        "value": 0.65
    },
    "act": {
        "name": "謎の言葉",
        "desc": "戦意を下げる",
        "cooldown": 4,
        "resolveDamage": 32
    }
};
const BUNDLED_DEFAULTS = [
    sansJson,
    papyrusJson,
    undyneJson,
    torielJson,
    floweyJson,
    friskJson,
    charaJson,
    asgoreJson,
    asrielJson,
    mettatonJson,
    gasterJson,
];
class CharacterRegistry {
    constructor() {
        this.map = new Map();
        this.order = [];
        for (const c of BUNDLED_DEFAULTS) {
            this.register(c);
        }
    }
    register(cfg) {
        if (!this.map.has(cfg.id)) {
            this.order.push(cfg.id);
        }
        this.map.set(cfg.id, cfg);
    }
    get(id) {
        return this.map.get(id) ?? this.map.get(this.order[0]);
    }
    has(id) {
        return this.map.has(id);
    }
    list() {
        return this.order.map((id) => this.map.get(id));
    }
    ids() {
        return [...this.order];
    }
    // Dynamically loads characters/manifest.json and each characters/<id>/character.json
    // so creators can add or edit characters in JSON without recompiling TypeScript.
    async loadFromManifest() {
        try {
            const res = await fetch('characters/manifest.json', { cache: 'no-cache' });
            if (!res.ok)
                return;
            const manifest = (await res.json());
            if (!Array.isArray(manifest.characters) || manifest.characters.length === 0)
                return;
            const loaded = [];
            for (const id of manifest.characters) {
                try {
                    const cRes = await fetch(`characters/${id}/character.json`, { cache: 'no-cache' });
                    if (cRes.ok) {
                        const cfg = (await cRes.json());
                        if (cfg && cfg.id)
                            loaded.push(cfg);
                    }
                }
                catch {
                    // Keep bundled fallback for this character if fetch fails
                }
            }
            if (loaded.length > 0) {
                this.map.clear();
                this.order = [];
                for (const cfg of loaded) {
                    this.register(cfg);
                }
            }
        }
        catch {
            // Offline / file:// fallback already populated from BUNDLED_DEFAULTS
        }
    }
}
export const characterRegistry = new CharacterRegistry();
// Generates a crisp procedural 16x16 pixel-art fallback sprite if a custom character lacks a PNG
export function createProceduralFallbackSpriteDataUrl(accentHex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const px = 4;
    const pattern = [
        '....11111111....',
        '...1222222221...',
        '..122222222221..',
        '..121122221121..',
        '..121122221121..',
        '..122222222221..',
        '...1221111221...',
        '....11111111....',
        '...1333333331...',
        '..133322223331..',
        '..133322223331..',
        '..133333333331..',
        '...1133333311...',
        '....111..111....',
        '...1111..1111...',
        '................',
    ];
    for (let r = 0; r < 16; r++) {
        for (let col = 0; col < 16; col++) {
            const ch = pattern[r][col];
            if (ch === '.')
                continue;
            ctx.fillStyle = ch === '1' ? '#080810' : ch === '2' ? '#ffffff' : accentHex;
            ctx.fillRect(col * px, r * px, px, px);
        }
    }
    return c.toDataURL('image/png');
}
