import { definePreset } from "@primeuix/styled";
import { tokens as t } from "./tokens";
const surface = t["color-surface"], ink = t["color-text"], muted = t["color-muted"], border = t["color-border"];
const primary = t["color-primary"], soft = t["color-soft"], hover = t["color-primary-hover"], active = t["color-primary-active"];
const focusRing = { width: t["focus-width"], style: "solid", color: primary, offset: "2px", shadow: "none" };
const form = {
  background: surface, disabledBackground: t["color-disabled"], filledBackground: surface, filledHoverBackground: surface, filledFocusBackground: surface,
  borderColor: border, hoverBorderColor: primary, focusBorderColor: primary, invalidBorderColor: t["color-danger"],
  color: ink, disabledColor: muted, placeholderColor: muted, invalidPlaceholderColor: t["color-danger"], shadow: "none",
  borderRadius: t.radius, paddingX: t["space-3"], paddingY: t["space-2"], focusRing, transitionDuration: "0s",
  sm: { fontSize: ".875rem", paddingX: t["space-2"], paddingY: t["space-2"] },
  lg: { fontSize: "1.125rem", paddingX: t["space-4"], paddingY: t["space-3"] },
};
function buttonColors(color: string, background: string, hoverBackground: string, activeBackground: string) {
  return { color, background, borderColor: background === surface ? border : background,
    hoverColor: color, hoverBackground, hoverBorderColor: hoverBackground,
    activeColor: color, activeBackground, activeBorderColor: activeBackground, focusRing };
}
const severities = { primary, secondary: muted, danger: t["color-danger"], success: t["color-success"], warn: t["color-warning"], info: primary, contrast: ink };
const messageColors = Object.fromEntries(Object.entries({ error: t["color-danger"], warn: t["color-warning"], success: t["color-success"], info: primary, secondary: muted, contrast: ink }).map(([key, color]) => [key, {
  background: surface, borderColor: color, color, shadow: "none", closeButton: { hoverBackground: soft, focusRing },
  outlined: { color, borderColor: color }, simple: { color },
}]));
/** Independent PrimeVue 4 preset. All application colors originate in tokens.ts. */
export const preset = definePreset({
  primitive: { borderRadius: { none: "0", xs: t.radius, sm: t.radius, md: t.radius, lg: t.radius, xl: t.radius } },
  semantic: {
    transitionDuration: "0s", disabledOpacity: t["disabled-opacity"], iconSize: "1rem", focusRing,
    primary: { 50: soft, 100: soft, 200: border, 300: border, 400: primary, 500: primary, 600: hover, 700: hover, 800: active, 900: active, 950: active },
    formField: form, content: { borderRadius: t.radius },
    mask: { background: t["color-mask"], color: surface, transitionDuration: "0s" },
    overlay: { select: { borderRadius: t.radius, shadow: "none" }, popover: { borderRadius: t.radius, shadow: "none" }, modal: { borderRadius: t.radius, padding: t["space-6"], shadow: "none" } },
    list: { padding: t["space-1"], gap: t["space-1"], header: { padding: t["space-2"] }, option: { padding: t["space-2"], borderRadius: t.radius }, optionGroup: { padding: t["space-2"], fontWeight: "700" } },
    colorScheme: { light: {
      primary: { color: primary, inverseColor: surface, hoverColor: hover, activeColor: active },
      text: { color: ink, hoverColor: primary, mutedColor: muted, hoverMutedColor: primary },
      content: { background: surface, hoverBackground: soft, borderColor: border, color: ink, hoverColor: ink },
      highlight: { background: soft, focusBackground: soft, color: primary, focusColor: primary }, formField: form,
      overlay: { select: { background: surface, borderColor: border, color: ink }, popover: { background: surface, borderColor: border, color: ink }, modal: { background: surface, borderColor: border, color: ink } },
      list: { option: { focusBackground: soft, selectedBackground: soft, selectedFocusBackground: soft, color: ink, focusColor: ink, selectedColor: primary, selectedFocusColor: primary }, optionGroup: { background: surface, color: muted } },
    } },
  },
  components: {
    datatable: {
      root: { transitionDuration: "0s" },
      header: { background: surface, color: ink, borderColor: border, borderWidth: "0 0 1px", padding: t["space-3"] },
      headerCell: { background: soft, color: ink, borderColor: border, padding: `${t["space-3"]} ${t["space-2"]}`,
        gap: t["space-2"], hoverBackground: soft, hoverColor: primary, selectedBackground: soft, selectedColor: primary, focusRing },
      row: { background: surface, color: ink, hoverBackground: soft, hoverColor: ink, selectedBackground: soft, selectedColor: ink, focusRing },
      bodyCell: { borderColor: border, selectedBorderColor: border, padding: `${t["space-3"]} ${t["space-2"]}` },
      column: { title: { fontWeight: "600" } }, sortIcon: { color: muted, hoverColor: primary, size: ".875rem" },
      paginator: { top: { borderColor: border, borderWidth: "0 0 1px" }, bottom: { borderColor: border, borderWidth: "0" } },
    },
    radiobutton: { root: { width: "1.25rem", height: "1.25rem", background: surface, borderColor: border,
      hoverBorderColor: primary, checkedBackground: primary, checkedBorderColor: primary, checkedHoverBackground: hover,
      checkedHoverBorderColor: hover, checkedFocusBorderColor: primary, focusBorderColor: primary,
      disabledBackground: t["color-disabled"], checkedDisabledBorderColor: border, invalidBorderColor: t["color-danger"],
      shadow: "none", transitionDuration: "0s", focusRing }, icon: { size: ".5rem", checkedColor: surface,
      checkedHoverColor: surface, disabledColor: muted } },
    paginator: { root: { background: surface, color: ink, padding: t["space-3"], gap: t["space-1"], borderRadius: t.radius, transitionDuration: "0s" },
      navButton: { background: surface, color: primary, width: "2.5rem", height: "2.5rem", borderRadius: t.radius,
        hoverBackground: soft, hoverColor: primary, selectedBackground: soft, selectedColor: primary, focusRing },
      currentPageReport: { color: muted }, jumpToPageInput: { maxWidth: "3rem" } },
    inputtext: { root: form },
    inputnumber: { root: { transitionDuration: "0s" }, button: { width: "2.5rem", borderRadius: t.radius, background: soft, hoverBackground: border, activeBackground: border, color: primary, hoverColor: primary, activeColor: primary, borderColor: border, hoverBorderColor: primary, activeBorderColor: primary } },
    button: {
      root: { borderRadius: t.radius, paddingX: t["space-4"], paddingY: t["space-2"], gap: t["space-2"], fontSize: "1rem", transitionDuration: "0s", focusRing,
        sm: { fontSize: ".875rem", paddingX: t["space-3"], paddingY: t["space-2"], iconOnlyWidth: "2.5rem" }, iconOnlyWidth: "2.75rem", label: { fontWeight: "600" } },
      colorScheme: { light: {
        root: { ...Object.fromEntries(Object.entries(severities).map(([key, color]) => [key, buttonColors(surface, color, color, color)])), primary: buttonColors(surface, primary, hover, active), secondary: buttonColors(primary, surface, soft, border) },
        outlined: Object.fromEntries(Object.entries(severities).map(([key, color]) => [key, { color, borderColor: color, hoverBackground: soft, activeBackground: soft }])),
        text: Object.fromEntries(Object.entries(severities).map(([key, color]) => [key, { color, hoverBackground: soft, activeBackground: soft }])),
      } },
    },
    select: { root: form, dropdown: { width: "2.5rem", color: muted }, overlay: { background: surface, borderColor: border, borderRadius: t.radius, color: ink, shadow: "none" },
      list: { padding: t["space-1"], gap: t["space-1"] }, option: { padding: t["space-2"], borderRadius: t.radius, color: ink, focusBackground: soft, focusColor: ink, selectedBackground: soft, selectedFocusBackground: soft, selectedColor: primary, selectedFocusColor: primary },
      optionGroup: { padding: t["space-2"], color: muted, fontWeight: "700", background: surface }, emptyMessage: { padding: t["space-3"] }, clearIcon: { color: muted } },
    checkbox: { root: { width: "1.25rem", height: "1.25rem", borderRadius: t.radius, background: surface, checkedBackground: primary, checkedHoverBackground: hover, disabledBackground: t["color-disabled"], borderColor: border, hoverBorderColor: primary, checkedBorderColor: primary, checkedHoverBorderColor: hover, checkedFocusBorderColor: primary, focusBorderColor: primary, invalidBorderColor: t["color-danger"], shadow: "none", transitionDuration: "0s", focusRing }, icon: { size: ".875rem", color: ink, checkedColor: surface, checkedHoverColor: surface, disabledColor: muted } },
    message: { root: { borderRadius: t.radius, borderWidth: "1px", transitionDuration: "0s" }, content: { padding: t["space-3"], gap: t["space-2"] }, text: { fontSize: "1rem", fontWeight: "400" }, icon: { size: "1rem" }, closeButton: { width: "2rem", height: "2rem", borderRadius: t.radius }, closeIcon: { size: "1rem" }, colorScheme: { light: messageColors } },
    skeleton: { root: { borderRadius: t.radius, background: soft }, colorScheme: { light: { root: { background: soft, animationBackground: soft } } } },
    dialog: { root: { background: surface, borderColor: border, color: ink, borderRadius: t.radius, shadow: "none" }, header: { padding: t["space-4"], gap: t["space-3"] }, title: { fontSize: "1.25rem", fontWeight: "700" }, content: { padding: `0 ${t["space-4"]} ${t["space-4"]}` }, footer: { padding: `0 ${t["space-4"]} ${t["space-4"]}`, gap: t["space-2"] } },
    drawer: { root: { background: surface, borderColor: border, color: ink, shadow: "none" }, header: { padding: t["space-4"] }, title: { fontSize: "1.25rem", fontWeight: "700" }, content: { padding: t["space-4"] } },
    confirmdialog: { icon: { size: "1.5rem", color: primary }, content: { gap: t["space-4"] } },
  },
});
