// 대사 화면 : Data/Story.json 의 장면을 차례로 보여 준다.
// 대사는 한 글자씩 나오고, 화면을 누르면 (나오는 중이면 끝까지 → 다 나왔으면 다음 대사)
// 장면 끝에 보기가 있으면 Choice 팝업, "@ending" 이면 점수로 결말을 골라 결말 대사 → Ending 팝업.
import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
import { zUpdateCtrl } from "snowha/zUpdateCtrl.js";
import { eMoveType } from "snowha/zCurves.js";
import { cAttribItem, cColorItem, cNovelTextItem, cPunchItem, eMotionAttrib, zUpdateUtil } from "snowha/zUpdateItems.js";
import { zParticleCtrl } from "snowha/SnowhaParticle.js";
import { zRule, zStory, zSound, zFx } from "../Modules/Define.js";

// 이야기 파일은 로딩 화면에서 함께 받는다
UICtrl.AddLoadTask(() => zStory.Load());

const CHARS = ["yuri", "doyun"];

class zTalkEvent extends zPaperEventBase {
    Init() {
        const O = this.Pp.Obj;
        this.Char = { yuri: O[eDf.Talk_Yuri], doyun: O[eDf.Talk_Doyun] };
        this.Base = {};
        for (const k of CHARS) {
            const c = this.Char[k];
            this.Base[k] = { x: c.x, y: c.y };
            c.ScaleOffset = [0.5, 1];   // 발밑 기준으로 숨쉬기
        }
        this.Face = { yuri: "smile", doyun: "smile" };
        this.Hop = { yuri: 0, doyun: 0 };          // 말할 때 톡 튀는 남은 시간
        this.ColorItem = { yuri: null, doyun: null };
        this.MoveItem = { yuri: null, doyun: null };
        this.Gone = { yuri: false, doyun: false };     // 퇴장한 인물
        this.Bg = { club: O[eDf.Talk_BgClub], festival: O[eDf.Talk_BgFestival] };
        this.Body = O[eDf.Talk_BodyText];
        this.NextMark = O[eDf.Talk_NextMark];
        this.Time = 0;
        this.Item = null;
        this.Typing = false;
        this.Busy = true;
    }

    Open() {
        super.Open();
        this.Time = 0;
        zFx.Loop("Sparkle", eDf.Talk, 360, 500, zRule.SparkleEvery, () => this.Pp.Visible);
        this.StartStory();
    }

    Close() {
        super.Close();
        zParticleCtrl.StopPaper(eDf.Talk);
    }

    // ------------------------------------------------------------ 진행
    StartStory() {
        zStory.Score = 0;
        this.CurBg = null;
        this.Fade(1, 0, 0.6);   // 검은 화면에서 밝아지며 시작
        this.GoScene(zStory.Data.start, false);
    }

    // 장면으로 이동. 장소가 바뀌면 어두워졌다가 밝아진다.
    GoScene(id, fade = true) {
        const scene = zStory.Scene(id);
        if (!scene) { console.error("Story.json : 장면 없음 " + id); return; }
        this.Scene = scene;
        this.After = scene.choice ? "@choice" : scene.next;
        this.Enter(scene, fade && scene.place != null);
    }

    // 결말 장면 : 점수로 고른다
    GoEnding() {
        const { ending, index } = zStory.PickEnding();
        this.Ending = ending;
        this.EndingIndex = index;
        this.Scene = ending;
        this.After = "@result";
        this.Enter(ending, true);
    }

    // 배경 · 장소 · 인물을 맞추고 첫 대사부터
    Enter(scene, fade) {
        this.Lines = scene.lines ?? [];
        this.LineIndex = -1;
        this.Busy = true;
        this.ClearText();
        const apply = () => {
            this.ApplyScene(scene);
            this.Busy = false;
            this.Next();
        };
        if (!fade) { apply(); return; }
        this.Fade(0, 1, 0.3, () => {
            apply();
            this.Fade(1, 0, 0.4);
        });
    }

    ApplyScene(scene) {
        const O = this.Pp.Obj;
        if (scene.bg) {
            for (const k in this.Bg) this.Bg[k].Visible = k == scene.bg;
            this.CurBg = scene.bg;
        }
        if (scene.tint) for (const k in this.Bg) this.Bg[k].Color = [...scene.tint];
        if (scene.place) {
            O[eDf.Talk_PlaceText].res.SetText(scene.place);
            zUpdateCtrl.Add(new cPunchItem(O[eDf.Talk_PlaceBg], 2.5, eMotionAttrib.PosY, 10));
            zUpdateCtrl.Add(new cPunchItem(O[eDf.Talk_PlaceText], 2.5, eMotionAttrib.PosY, 10));
        }
        if (scene.cast) {
            for (const k of CHARS) {
                const c = this.Char[k];
                if (this.ColorItem[k]) { zUpdateCtrl.Remove(this.ColorItem[k]); this.ColorItem[k] = null; }
                if (this.MoveItem[k]) { zUpdateCtrl.Remove(this.MoveItem[k]); this.MoveItem[k] = null; }
                c.x = this.Base[k].x;
                c.Visible = scene.cast.includes(k);
                c.Color = [...zRule.NarrColor];
                this.Gone[k] = !c.Visible;
            }
        }
    }

    Next() {
        if (this.Busy) return;
        this.LineIndex++;
        if (this.LineIndex < this.Lines.length) { this.ShowLine(this.Lines[this.LineIndex]); return; }

        // 장면의 대사가 끝났다
        this.NextMark.Visible = false;
        switch (this.After) {
            case "@choice": this.OpenChoice(); break;
            case "@ending": this.GoEnding(); break;
            case "@result": this.OpenResult(); break;
            default: if (this.After) this.GoScene(this.After);
        }
    }

    // ------------------------------------------------------------ 대사 한 줄
    ShowLine(line) {
        const O = this.Pp.Obj;
        const data = zStory.Data;
        const who = line.who ?? "narr";

        // 표정
        if (line.look) for (const k in line.look) this.SetFace(k, line.look[k]);
        if (line.face && this.Char[who]) this.SetFace(who, line.face);

        // 퇴장
        if (line.exit && this.Char[line.exit] && !this.Gone[line.exit]) this.Exit(line.exit);

        // 말하는 사람은 밝게, 나머지는 어둡게
        for (const k of CHARS) {
            if (this.Gone[k]) continue;
            const target = who == "narr" ? zRule.NarrColor : (k == who ? [1, 1, 1, 1] : zRule.DimColor);
            this.TintChar(k, target);
        }
        if (this.Char[who]) this.Hop[who] = 0.28;

        // 이름표
        const cast = data.cast[who];
        const nameBg = O[eDf.Talk_NameBg], nameText = O[eDf.Talk_NameText];
        nameBg.Visible = nameText.Visible = !!cast;
        if (cast) {
            nameBg.Color = [...cast.color];
            nameText.res.SetText(cast.name);
            zUpdateCtrl.Add(new cPunchItem(nameBg, 3, eMotionAttrib.PosY, -8));
            zUpdateCtrl.Add(new cPunchItem(nameText, 3, eMotionAttrib.PosY, -8));
        }

        // 해설은 연한 색으로
        this.Body.Color = who == "narr" ? [0.86, 0.84, 0.95, 1] : [1, 1, 1, 1];

        // 한 글자씩
        if (this.Item) zUpdateCtrl.Remove(this.Item);
        this.Typing = true;
        this.NextMark.Visible = false;
        this.Item = zUpdateCtrl.Add(new cNovelTextItem(this.Body, zRule.LetterSec, this.WrapWords(line.text)), 0, null, null, null, () => {
            this.Typing = false;
            this.Item = null;
        });
    }

    // 띄어쓰기 단위로 줄을 미리 나눈다 (엔진은 한글을 글자 단위로 나눠 단어가 쪼개진다)
    WrapWords(text) {
        if (!this.Measure) this.Measure = document.createElement("canvas").getContext("2d");
        const ctx = this.Measure;
        ctx.font = UICtrl.ResTextStyle[this.Body.res.StyleIndex].Font;
        const max = this.Body.width - 4;
        return text.split("\n").map(para => {
            const lines = [];
            let cur = "";
            for (const word of para.split(" ")) {
                const test = cur ? cur + " " + word : word;
                if (cur && ctx.measureText(test).width > max) { lines.push(cur); cur = word; }
                else cur = test;
            }
            lines.push(cur);
            return lines.join("\n");
        }).join("\n");
    }

    ClearText() {
        if (this.Item) { zUpdateCtrl.Remove(this.Item); this.Item = null; }
        this.Typing = false;
        this.Body.res.SetText(" ");
        this.NextMark.Visible = false;
    }

    SetFace(who, face) {
        const c = this.Char[who];
        const f = zStory.Data.faces[face];
        if (!c || f == null) return;
        this.Face[who] = face;
        c.Frame = f + (who == "yuri" ? zRule.YuriOutfit : 0);
    }

    TintChar(who, target) {
        const c = this.Char[who];
        if (!c.Visible) return;
        if (this.ColorItem[who]) zUpdateCtrl.Remove(this.ColorItem[who]);
        this.ColorItem[who] = zUpdateCtrl.Add(new cColorItem(c, eMoveType.OutQuad, 6, [...c.Color], [...target]));
    }

    Exit(who) {
        const c = this.Char[who];
        this.Gone[who] = true;
        if (this.ColorItem[who]) zUpdateCtrl.Remove(this.ColorItem[who]);
        const from = [...c.Color], to = [from[0], from[1], from[2], 0];
        this.ColorItem[who] = zUpdateCtrl.Add(new cColorItem(c, eMoveType.InQuad, 1.5, from, to, false));
        this.MoveItem[who] = zUpdateCtrl.Add(new cAttribItem(c, eMotionAttrib.PosX, eMoveType.InQuad, 1.5, this.Base[who].x, this.Base[who].x + 260, false));
    }

    // ------------------------------------------------------------ 보기 · 결말
    OpenChoice() {
        this.Busy = true;
        UICtrl.Paper[eDf.Choice].Event.Show(this.Scene.choice, option => this.OnPick(option));
    }

    OnPick(option) {
        zStory.Score += option.score ?? 0;
        this.ShowScorePop(option.score ?? 0);
        this.Busy = false;
        this.GoScene(option.next);
    }

    ShowScorePop(score) {
        const pop = this.Pp.Obj[eDf.Talk_ScorePop];
        const y = 790;
        pop.res.SetText(score > 0 ? `+${score} ♥` : score < 0 ? `${score} ♡` : "♡");
        pop.Color = [1, 1, 1, 1];
        zUpdateCtrl.Add(new cAttribItem(pop, eMotionAttrib.PosY, eMoveType.OutQuad, 0.9, y, y - 90, false));
        zUpdateCtrl.Add(new cAttribItem(pop, eMotionAttrib.Alpha, eMoveType.InQuad, 0.9, 1, 0, false));
        zUpdateCtrl.Add(new cPunchItem(pop, 2, eMotionAttrib.Scale, 0.4, false));
    }

    OpenResult() {
        this.Busy = true;
        UICtrl.Paper[eDf.Ending].Event.Show(this.Ending, this.EndingIndex, zStory.Score);
    }

    // 화면 전체 어둡게 / 밝게
    Fade(from, to, sec, onFinish = null) {
        const fade = this.Pp.Obj[eDf.Talk_Fade];
        const c = fade.Color;
        zUpdateCtrl.Add(new cColorItem(fade, eMoveType.InOutQuad, 1 / sec, [c[0], c[1], c[2], from], [c[0], c[1], c[2], to], to > 0),
            0, null, null, null, onFinish);
    }

    // ------------------------------------------------------------ 입력 · 매 프레임
    OnClick(oj, index, button) {
        if (index != eDf.Talk_TapArea || this.Busy) return;
        const p = UICtrl.LastMousePos;
        zParticleCtrl.Play("TapRipple", eDf.Talk, p.x, p.y);
        if (this.Typing) {
            this.Item?.Finish();   // 끝까지 바로 보여 준다
            return;
        }
        zSound.Play("Click", zRule.ClickVolume);
        this.Next();
    }

    Update(DeltaTime) {
        this.Time += DeltaTime;
        for (let i = 0; i < CHARS.length; i++) {
            const k = CHARS[i], c = this.Char[k];
            if (this.Hop[k] > 0) this.Hop[k] = Math.max(0, this.Hop[k] - DeltaTime);
            const hop = Math.sin((1 - this.Hop[k] / 0.28) * Math.PI) * (this.Hop[k] > 0 ? 16 : 0);
            c.y = this.Base[k].y + Math.sin(this.Time * 2 + i * 1.9) * 4 - hop;
            const s = 1 + Math.sin(this.Time * 2 + i * 1.9 + 0.6) * 0.008;
            c.Scale = [s, s];
        }
        // ▼ 표시 : 대사가 다 나오면 깜빡이며 통통
        const ready = !this.Typing && !this.Busy && this.Item == null && this.LineIndex >= 0;
        this.NextMark.Visible = ready && Math.sin(this.Time * 6) > -0.6;
        this.NextMark.y = 1150 + Math.abs(Math.sin(this.Time * 4)) * 8;
    }
}
export { zTalkEvent };
