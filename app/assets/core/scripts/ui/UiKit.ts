import { Node, UITransform, Graphics, Label, Layers, Color, UIOpacity, tween, Vec3, HorizontalTextAlignment, VerticalTextAlignment, BlockInputEvents, view, EditBox, Sprite, SpriteFrame, Mask, Rect, sys } from 'cc';
import { fonts } from '../services/FontService';
import { gameIcons } from '../services/GameIconService';
import { coreSfx } from '../services/CoreSfxService';
import { CoreColors, themeColor } from '../theme/CoreTheme';

/**
 * Core UI kit, drawn in code (Graphics + Label) – no prefabs needed.
 * All sizes are in design units (Design Resolution width = 720).
 * The approved mockups were drawn at 390 px wide, so `MOCK` converts mockup px -> design units.
 */
export const MOCK = 720 / 390;
export const BORDER = Math.round(3 * MOCK);   // ~6
export const RAISE = Math.round(5 * MOCK);    // ~9  (thick bottom edge = "raised" look)

/** Create an empty UI node (UI_2D layer + UITransform) under `parent`. */
export function uiNode(name: string, parent: Node, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    const t = n.addComponent(UITransform);
    t.setContentSize(w, h);
    parent.addChild(n);
    return n;
}

export function col(hex: string, alpha?: number): Color {
    const c = themeColor(hex);
    if (alpha !== undefined) c.a = Math.round(alpha * 255);
    return c;
}

/** Rounded rect centred on (cx, cy). */
export function roundRect(g: Graphics, cx: number, cy: number, w: number, h: number, r: number): void {
    g.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(r, w / 2, h / 2));
}

export interface PanelOpts {
    w: number; h: number;
    fill?: string; radius?: number;
    raise?: number;            // 0 = flat
    border?: number;
    circle?: boolean;
}

export interface Panel { root: Node; face: Node; opts: PanelOpts }

/**
 * A "raised" card/button shape: ink shadow underneath + coloured face with ink outline.
 * `face` is a child node: put content on it, it moves down when pressed.
 */
export function panel(parent: Node, name: string, o: PanelOpts): Panel {
    const raise = o.raise ?? RAISE;
    const border = o.border ?? BORDER;
    const r = o.radius ?? 16 * MOCK;
    const root = uiNode(name, parent, o.w, o.h + raise);
    if (raise > 0) {
        const sh = root.addComponent(Graphics);
        sh.fillColor = col(CoreColors.ink);
        if (o.circle) sh.circle(0, -raise, o.w / 2 + border / 2);
        else roundRect(sh, 0, -raise, o.w + border, o.h + border, r);
        sh.fill();
    }
    const face = uiNode('face', root, o.w, o.h);
    const g = face.addComponent(Graphics);
    g.lineWidth = border;
    g.strokeColor = col(CoreColors.ink);
    g.fillColor = col(o.fill ?? CoreColors.white);
    if (o.circle) g.circle(0, 0, o.w / 2);
    else roundRect(g, 0, 0, o.w, o.h, r);
    g.fill();
    if (border > 0) g.stroke();
    return { root, face, opts: { ...o, raise } };
}

export interface LabelOpts {
    size: number; color?: string;
    /** true (default) = display font (Baloo 2); false = body font (Nunito). */
    bold?: boolean;
    align?: 'left' | 'center' | 'right'; width?: number;
    /** Wrap onto several lines inside `width` instead of shrinking. */
    wrap?: boolean;
}

/** Apply the Core font to a label (system font until fonts are loaded). */
export function applyFont(l: Label, display: boolean): void {
    const f = display ? fonts.display : fonts.body;
    if (f) {
        l.useSystemFont = false;
        l.font = f;
        l.isBold = false;
    } else {
        l.useSystemFont = true;
        l.fontFamily = 'Arial';
        l.isBold = true;
    }
}

export function label(parent: Node, text: string, o: LabelOpts): Label {
    const lineH = Math.round(o.size * 1.25);
    const n = uiNode('label', parent, o.width ?? 0, lineH);
    const l = n.addComponent(Label);
    applyFont(l, o.bold ?? true);
    l.fontSize = o.size;
    l.lineHeight = lineH;
    l.color = col(o.color ?? CoreColors.ink);
    l.horizontalAlign = o.align === 'left' ? HorizontalTextAlignment.LEFT
        : o.align === 'right' ? HorizontalTextAlignment.RIGHT : HorizontalTextAlignment.CENTER;
    l.verticalAlign = VerticalTextAlignment.CENTER;
    if (o.width) {
        // Fix the box size BEFORE setting the text: with the default overflow (NONE) Cocos would shrink
        // the box to the measured text width – measured with a fallback font while the web font loads.
        l.overflow = o.wrap ? Label.Overflow.RESIZE_HEIGHT : Label.Overflow.SHRINK;
        l.enableWrapText = !!o.wrap;
        n.getComponent(UITransform)!.setContentSize(o.width, lineH);
    }
    l.string = text;
    return l;
}

/** Rough text width for system fonts (good enough to size chips). */
export function estimateTextWidth(text: string, size: number): number {
    return text.length * size * 0.55;
}

/** Makes `target` tappable; `face` (if given) sinks by `raise` while pressed. */
export function pressable(target: Node, onTap: () => void, face?: Node, raise = RAISE): void {
    const down = () => face?.setPosition(0, -raise * 0.8);
    const up = () => face?.setPosition(0, 0);
    target.on(Node.EventType.TOUCH_START, down);
    target.on(Node.EventType.TOUCH_CANCEL, up);
    target.on(Node.EventType.TOUCH_END, () => { up(); coreSfx.play('click'); onTap(); });   // click on release (not on cancel)
}

/** Pill with text (labels under map nodes, status tags...). */
export function chip(parent: Node, text: string, fill: string = CoreColors.white, size = 12 * MOCK): Node {
    const w = estimateTextWidth(text, size) + 26 * MOCK * 0.9;
    const h = 26 * MOCK;
    const p = panel(parent, 'chip', { w, h, fill, radius: h / 2, raise: 0, border: Math.round(2.5 * MOCK) });
    label(p.face, text, { size, bold: true });
    return p.root;
}

/**
 * Big raised button. `icon` (optional, from ui/Icons) is drawn left of the text;
 * icon + text are centred together. Every Core action button should have one.
 */
export function button(parent: Node, text: string, w: number, fill: string, onTap: () => void,
                       icon?: (g: Graphics) => void, textColor: string = CoreColors.ink): Node {
    const h = 54 * MOCK;
    const p = panel(parent, 'button', { w, h, fill, radius: 16 * MOCK });
    const size = 19 * MOCK;
    if (!icon) {
        label(p.face, text, { size, bold: true, width: w - 24 * MOCK, color: textColor });
    } else {
        const iconW = 24 * MOCK, gap = 10 * MOCK;
        const maxText = w - 24 * MOCK - iconW - gap;
        const textW = Math.min(maxText, estimateTextWidth(text, size) + 6 * MOCK);
        const groupW = iconW + gap + textW;
        const ig = uiNode('icon', p.face).addComponent(Graphics);
        ig.lineWidth = 2.8 * MOCK; ig.strokeColor = col(textColor);
        ig.lineCap = Graphics.LineCap.ROUND; ig.lineJoin = Graphics.LineJoin.ROUND;
        ig.node.setPosition(-groupW / 2 + iconW / 2, 0);
        ig.node.setScale(0.95, 0.95, 1);
        icon(ig);
        label(p.face, text, { size, bold: true, align: 'left', width: textW, color: textColor })
            .node.setPosition(-groupW / 2 + iconW + gap + textW / 2, 0);
    }
    pressable(p.root, onTap, p.face);
    return p.root;
}

/** Square icon button (header). `draw` paints the icon centred at (0,0). */
export function iconButton(parent: Node, name: string, draw: (g: Graphics) => void, onTap: () => void, badge?: number): Node {
    const s = 48 * MOCK;
    const p = panel(parent, name, { w: s, h: s, fill: CoreColors.white, radius: 14 * MOCK, raise: Math.round(4 * MOCK) });
    const icon = uiNode('icon', p.face);
    const g = icon.addComponent(Graphics);
    g.lineWidth = 2.6 * MOCK;
    g.strokeColor = col(CoreColors.ink);
    g.lineCap = Graphics.LineCap.ROUND;
    g.lineJoin = Graphics.LineJoin.ROUND;
    draw(g);
    if (badge && badge > 0) {
        const b = panel(p.face, 'badge', { w: 24 * MOCK, h: 24 * MOCK, fill: CoreColors.badge, raise: 0, circle: true, border: Math.round(2.5 * MOCK) });
        b.root.setPosition(s / 2 - 2 * MOCK, s / 2 - 2 * MOCK);
        label(b.face, String(badge), { size: 12 * MOCK, color: CoreColors.white });
    }
    pressable(p.root, onTap, p.face, 4 * MOCK);
    return p.root;
}

/** Short message at the bottom of the screen that fades away (O4). */
export function toast(parent: Node, text: string, bottomY: number): void {
    const old = parent.getChildByName('toast');
    if (old) old.destroy();
    const w = Math.min(640, estimateTextWidth(text, 16 * MOCK) + 60 * MOCK);
    const p = panel(parent, 'toast', { w, h: 50 * MOCK, fill: CoreColors.ink, radius: 18 * MOCK, raise: Math.round(5 * MOCK) });
    // yellow "raise" under a dark toast, as in the mockup
    const sh = p.root.getComponent(Graphics);
    if (sh) { sh.clear(); sh.fillColor = col(CoreColors.yellow); roundRect(sh, 0, -5 * MOCK, w + BORDER, 50 * MOCK + BORDER, 18 * MOCK); sh.fill(); }
    label(p.face, text, { size: 16 * MOCK, color: CoreColors.white });
    p.root.setPosition(0, bottomY + 60 * MOCK);
    const op = p.root.addComponent(UIOpacity);
    tween(op).delay(1.8).to(0.3, { opacity: 0 }).call(() => p.root.destroy()).start();
    p.root.setScale(new Vec3(0.9, 0.9, 1));
    tween(p.root).to(0.15, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
}

/**
 * Full-screen layer for a modal: dark dim background that swallows touches.
 * Content goes on the returned node (centre origin). Destroy it to close.
 */
export function modalLayer(parent: Node, name = 'modal'): Node {
    const size = view.getVisibleSize();
    const layer = uiNode(name, parent, size.width, size.height);
    layer.addComponent(BlockInputEvents);
    const g = layer.addComponent(Graphics);
    g.fillColor = col(CoreColors.ink, 0.58);
    g.rect(-size.width / 2 - 10, -size.height / 2 - 10, size.width + 20, size.height + 20);
    g.fill();
    return layer;
}

/** Modal card (paper colour, thick raise) with a small "pop in" animation. Returns the face to fill. */
export function modalCard(layer: Node, w: number, h: number): Node {
    const p = panel(layer, 'card', { w, h, fill: CoreColors.paper, radius: 26 * MOCK, raise: Math.round(7 * MOCK), border: Math.round(3.5 * MOCK) });
    p.root.setScale(new Vec3(0.85, 0.85, 1));
    tween(p.root).to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    return p.face;
}

/** On/off switch (58 x 34 mockup px). Calls onChange with the new value. */
export function toggleSwitch(parent: Node, on: boolean, onChange: (on: boolean) => void): Node {
    const w = 58 * MOCK, h = 34 * MOCK;
    const n = uiNode('switch', parent, w, h);
    const g = n.addComponent(Graphics);
    let value = on;
    const draw = () => {
        g.clear();
        g.lineWidth = BORDER;
        g.strokeColor = col(CoreColors.ink);
        g.fillColor = col(value ? CoreColors.green : CoreColors.disabled);
        roundRect(g, 0, 0, w, h, h / 2);
        g.fill(); g.stroke();
        const r = 11 * MOCK;
        const cx = value ? w / 2 - 3 * MOCK - r : -w / 2 + 3 * MOCK + r;
        g.fillColor = col(CoreColors.white);
        g.lineWidth = 2.5 * MOCK;
        g.circle(cx, 0, r);
        g.fill(); g.stroke();
    };
    draw();
    // click after onChange: switching sound effects OFF stays silent, switching ON gives the click
    n.on(Node.EventType.TOUCH_END, () => { value = !value; draw(); onChange(value); coreSfx.play('click'); });
    return n;
}

/** Square "X" close button for modals (top-right of the card face). */
export function closeButton(face: Node, faceW: number, faceH: number, onTap: () => void): Node {
    const s = 44 * MOCK;
    const p = panel(face, 'close', { w: s, h: s, fill: CoreColors.white, radius: 12 * MOCK, raise: Math.round(3 * MOCK) });
    p.root.setPosition(faceW / 2 - 14 * MOCK - s / 2, faceH / 2 - 14 * MOCK - s / 2);
    const g = uiNode('x', p.face).addComponent(Graphics);
    g.lineWidth = 3 * MOCK; g.strokeColor = col(CoreColors.ink); g.lineCap = Graphics.LineCap.ROUND;
    const k = 6 * MOCK;
    g.moveTo(-k, -k); g.lineTo(k, k); g.moveTo(-k, k); g.lineTo(k, -k); g.stroke();
    pressable(p.root, onTap, p.face, 3 * MOCK);
    return p.root;
}

/**
 * Text field (M1/M10): bordered box + native keyboard (EditBox).
 * `suffix` = small chip shown at the right (e.g. "#4821").
 */
export function textInput(parent: Node, w: number, value: string, placeholder: string, maxLength: number,
                          onChange: (text: string) => void, suffix?: string): EditBox {
    const h = 54 * MOCK;
    const box = uiNode('input', parent, w, h);
    const g = box.addComponent(Graphics);
    g.lineWidth = BORDER; g.strokeColor = col(CoreColors.ink); g.fillColor = col(CoreColors.white);
    roundRect(g, 0, 0, w, h, 14 * MOCK); g.fill(); g.stroke();
    const suffixW = suffix ? estimateTextWidth(suffix, 14 * MOCK) + 30 * MOCK : 0;
    if (suffix) {
        const c = chip(box, suffix, CoreColors.cream, 14 * MOCK);
        c.setPosition(w / 2 - 10 * MOCK - suffixW / 2, 0);
    }
    const editW = w - 32 * MOCK - suffixW;
    const en = uiNode('edit', box, editW, h - 8 * MOCK);
    en.setPosition(-w / 2 + 16 * MOCK + editW / 2, 0);
    const eb = en.addComponent(EditBox);
    eb.inputMode = EditBox.InputMode.SINGLE_LINE;
    eb.returnType = EditBox.KeyboardReturnType.DONE;
    eb.maxLength = maxLength;
    eb.placeholder = placeholder;
    eb.string = value;
    // Lay the EditBox's own labels out explicitly: vertically centred, filling the edit area.
    const style = (l: Label | null, hex: string) => {
        if (!l) return;
        applyFont(l, false);
        l.fontSize = 19 * MOCK; l.lineHeight = 26 * MOCK;
        l.color = col(hex);
        l.overflow = Label.Overflow.CLAMP;
        l.enableWrapText = false;
        l.horizontalAlign = HorizontalTextAlignment.LEFT;
        l.verticalAlign = VerticalTextAlignment.CENTER;
        const t = l.node.getComponent(UITransform)!;
        t.setAnchorPoint(0, 0.5);
        t.setContentSize(editW, h - 8 * MOCK);
        l.node.setPosition(-editW / 2, 0);
    };
    style(eb.textLabel, CoreColors.ink);
    style(eb.placeholderLabel, CoreColors.muted);
    en.on('text-changed', () => onChange(eb.string));
    en.on('editing-did-ended', () => onChange(eb.string));
    if (sys.isNative) mirrorNativeInput(en, eb, editW, h - 8 * MOCK);
    if (sys.isMobile) liftAboveKeyboard(box, en);
    return eb;
}

/**
 * Phone keyboard (bug 2026-12-04, M9 step 2): the keyboard covers the lower ~45 % of the screen and the engine does
 * not move the view, so a field low in a centred modal card was hidden. While editing, the card (the 'card' ancestor
 * from modalCard) slides up until the field sits at ~66 % of the screen height; it slides back when editing ends.
 */
function liftAboveKeyboard(box: Node, en: Node): void {
    const findCard = (): Node | null => {
        let n: Node | null = box.parent;
        while (n && n.name !== 'card') n = n.parent;
        return n;
    };
    let lifted: Node | null = null, baseY = 0;
    en.on('editing-did-began', () => {
        const card = findCard();
        if (!card || lifted) return;
        const size = view.getVisibleSize(), origin = view.getVisibleOrigin();
        const target = origin.y + size.height * 0.66;
        const dy = target - box.worldPosition.y;
        if (dy <= 0) return;
        lifted = card; baseY = card.position.y;
        tween(card).to(0.2, { position: new Vec3(card.position.x, baseY + dy, 0) }, { easing: 'quadOut' }).start();
    });
    const drop = () => {
        const card = lifted;
        if (!card || !card.isValid) { lifted = null; return; }
        lifted = null;
        tween(card).to(0.2, { position: new Vec3(card.position.x, baseY, 0) }, { easing: 'quadOut' }).start();
    };
    en.on('editing-did-ended', drop);
    en.on('editing-return', drop);
}

/**
 * iPhone / Android build (bug 2026-11-24): Cocos' native EditBox types into its own small text bar above the
 * keyboard and hides the box's label while editing, so the player did not see the name inside the game's box.
 * Here the box shows its OWN copy of the text (+ blinking caret while typing), updated on every keystroke
 * ('text-changed'); the EditBox's labels are made invisible so nothing is drawn twice.
 * (The small bar above the keyboard itself is part of the Cocos engine on native; removing it needs an engine change.)
 */
function mirrorNativeInput(en: Node, eb: EditBox, editW: number, editH: number): void {
    const hide = (l: Label | null) => { if (l) { const c = l.color.clone(); c.a = 0; l.color = c; } };
    hide(eb.textLabel); hide(eb.placeholderLabel);
    const clip = uiNode('mirror', en, editW, editH);     // clips long names at the box edge
    const mask = clip.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;
    const mk = (name: string, hex: string) => {
        const n = uiNode(name, clip, editW, editH);
        n.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
        n.setPosition(-editW / 2, 0);
        const l = n.addComponent(Label);
        applyFont(l, false);
        l.fontSize = 19 * MOCK; l.lineHeight = 26 * MOCK;
        l.color = col(hex);
        l.overflow = Label.Overflow.NONE;
        l.enableWrapText = false;
        l.horizontalAlign = HorizontalTextAlignment.LEFT;
        l.verticalAlign = VerticalTextAlignment.CENTER;
        return l;
    };
    const hint = mk('mirrorHint', CoreColors.muted);
    const text = mk('mirrorText', CoreColors.ink);
    const caretN = uiNode('caret', clip, 3 * MOCK, 24 * MOCK);
    const cg = caretN.addComponent(Graphics);
    cg.fillColor = col(CoreColors.ink); cg.rect(-1.5 * MOCK, -12 * MOCK, 3 * MOCK, 24 * MOCK); cg.fill();
    const caretOp = caretN.addComponent(UIOpacity);
    caretOp.opacity = 0;
    let editing = false;
    const refresh = () => {
        const s = eb.string;
        text.string = s;
        hint.string = s ? '' : eb.placeholder;
        text.updateRenderData(true);
        const tw = s ? text.node.getComponent(UITransform)!.width : 0;
        // long text: keep the end (and the caret) visible inside the box
        const x0 = -editW / 2 + Math.min(0, editW - 6 * MOCK - tw);
        text.node.setPosition(x0, 0);
        caretN.setPosition(x0 + tw + 2 * MOCK, 0);
    };
    let blink = 0;
    const tick = () => {
        if (!en.isValid) return;
        blink = (blink + 1) % 2;
        caretOp.opacity = editing && blink ? 255 : 0;
    };
    const timer = setInterval(() => { if (!en.isValid) clearInterval(timer); else tick(); }, 500);
    en.on('editing-did-began', () => { editing = true; blink = 1; caretOp.opacity = 255; refresh(); });
    en.on('text-changed', refresh);
    en.on('editing-did-ended', () => { editing = false; caretOp.opacity = 0; refresh(); });
    en.on('editing-return', () => { editing = false; caretOp.opacity = 0; refresh(); });
    refresh();
}

/** Thick-bordered progress bar (0..1). */
export function progressBar(parent: Node, w: number, value: number, fill: string = CoreColors.yellow): Node {
    const h = 22 * MOCK;
    const n = uiNode('bar', parent, w, h);
    const g = n.addComponent(Graphics);
    g.fillColor = col(CoreColors.white);
    roundRect(g, 0, 0, w, h, h / 2); g.fill();
    const v = Math.max(0, Math.min(1, value));
    if (v > 0) {
        g.fillColor = col(fill);
        const fw = Math.max(h, w * v);
        g.roundRect(-w / 2, -h / 2, fw, h, h / 2); g.fill();
    }
    g.lineWidth = BORDER; g.strokeColor = col(CoreColors.ink);
    roundRect(g, 0, 0, w, h, h / 2); g.stroke();
    return n;
}

/**
 * Game cover. With `coverPath` (GameEntry.cover) the real image is shown, cropped from the centre to fit w×h
 * (covers are 3:2; S5 shows a square, M4 a 2:1 strip) with rounded corners. Until it loads, or without
 * a cover, a placeholder is drawn: diagonal stripes in the game colour + caption.
 */
export function coverArt(parent: Node, w: number, h: number, color: string, caption: string, coverPath?: string): Node {
    const n = uiNode('cover', parent, w, h);
    const g = n.addComponent(Graphics);
    const r = 16 * MOCK;
    g.fillColor = col(color);
    roundRect(g, 0, 0, w, h, r); g.fill();
    // light stripes
    g.strokeColor = col(CoreColors.white, 0.22); g.lineWidth = 14 * MOCK;
    for (let x = -w - h; x < w + h; x += 28 * MOCK) {
        const x0 = Math.max(-w / 2 + r / 2, x - h / 2), x1 = Math.min(w / 2 - r / 2, x + h / 2);
        if (x1 <= x0) continue;
        g.moveTo(x0, x0 - x); g.lineTo(x1, x1 - x);
    }
    g.stroke();
    g.lineWidth = BORDER; g.strokeColor = col(CoreColors.ink);
    roundRect(g, 0, 0, w, h, r); g.stroke();
    const tag = chip(n, caption, CoreColors.white, 13 * MOCK);

    if (coverPath) {
        const show = (base: SpriteFrame | null) => {
            if (!base || !n.isValid) return;
            tag.destroy();
            putCoverImage(n, base, w, h, r);
        };
        const cached = gameIcons.cached(coverPath);
        if (cached !== undefined) show(cached);
        else gameIcons.load(coverPath).then(show);
    }
    return n;
}

/** Real cover image: centre crop to w×h, clipped to a rounded rectangle, ink border on top. */
function putCoverImage(n: Node, base: SpriteFrame, w: number, h: number, r: number): void {
    const iw = base.rect.width, ih = base.rect.height;
    const target = w / h;
    let cw = iw, ch = ih;
    if (iw / ih > target) cw = ih * target; else ch = iw / target;
    const frame = new SpriteFrame();
    frame.texture = base.texture;
    frame.rect = new Rect(base.rect.x + (iw - cw) / 2, base.rect.y + (ih - ch) / 2, cw, ch);

    const clip = uiNode('clip', n, w, h);
    const mask = clip.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_STENCIL;
    const mg = clip.getComponent(Graphics);   // created by the Mask
    if (mg) { mg.clear(); roundRect(mg, 0, 0, w - BORDER, h - BORDER, r); mg.fill(); }

    const pic = uiNode('pic', clip, w, h);
    const sp = pic.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.spriteFrame = frame;
    pic.getComponent(UITransform)!.setContentSize(w, h);

    const border = uiNode('border', n, w, h).addComponent(Graphics);
    border.lineWidth = BORDER; border.strokeColor = col(CoreColors.ink);
    roundRect(border, 0, 0, w, h, r); border.stroke();
}

/**
 * Game icon inside a coloured badge (`face` = the badge's face node, `d` = its size).
 * Shows the order number while the icon loads, or when the game has no icon (GameEntry.icon).
 */
export function putGameBadge(face: Node, game: { order: number; icon?: string }, d: number, numSize: number): void {
    const put = (frame: SpriteFrame) => {
        const size = d * 0.92;
        const n = uiNode('icon', face, size, size);
        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.spriteFrame = frame;
        n.getComponent(UITransform)!.setContentSize(size, size);
    };
    const cached = game.icon ? gameIcons.cached(game.icon) : null;
    if (cached) { put(cached); return; }
    const num = label(face, String(game.order), { size: numSize });
    if (game.icon) gameIcons.load(game.icon).then((f) => {
        if (f && num.node.isValid && face.isValid) { num.node.destroy(); put(f); }
    });
}

/** Simple stroke-icon holder: returns a Graphics ready to draw (ink, round caps). */
export function iconGraphics(parent: Node, width = 2.6 * MOCK): Graphics {
    const g = uiNode('icon', parent).addComponent(Graphics);
    g.lineWidth = width; g.strokeColor = col(CoreColors.ink);
    g.lineCap = Graphics.LineCap.ROUND; g.lineJoin = Graphics.LineJoin.ROUND;
    return g;
}
