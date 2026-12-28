import { UICtrl, eDf, zPaperEventBase } from "snowha/SnowhaEngine.js?version=1";
export class zTitleEvent extends zPaperEventBase { OnClick(o, i) { if (i == eDf.Title_BtnStart) { this.Close(); UICtrl.Paper[eDf.Stage].Event.Open(); } } }
