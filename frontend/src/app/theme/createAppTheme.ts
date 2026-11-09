import { createTheme } from "@mui/material/styles";
import type {} from "@mui/x-date-pickers/themeAugmentation";
import { palettes, typography } from "./palette";
import { motion, surfaceTransition } from "./motion";

export function createAppTheme(dark: boolean, reducedMotion = false) {
  const p = palettes[dark ? "dark" : "light"];
  const duration = reducedMotion ? 0 : motion.duration;
  return createTheme({
    transitions: {
      duration: {
        shortest: duration,
        shorter: duration,
        short: duration,
        standard: duration,
        complex: duration,
        enteringScreen: duration,
        leavingScreen: duration,
      },
      easing: {
        easeInOut: motion.easing,
        easeOut: motion.easing,
        easeIn: motion.easing,
        sharp: motion.easing,
      },
    },
    palette: {
      mode: dark ? "dark" : "light",
      primary: { main: p.green, contrastText: dark ? "#17261b" : "#fff" },
      background: { default: p.page, paper: p.surface },
      text: { primary: p.ink, secondary: p.muted },
      divider: p.line,
      success: { main: dark ? "#add1a1" : "#386542" },
      info: { main: dark ? "#9fb9ad" : "#526e67" },
      warning: { main: dark ? "#d7bb7f" : "#8b6d30" },
      error: { main: dark ? "#e69b8e" : "#b65449" },
    },
    typography: {
      fontFamily: typography.body,
      h1: {
        fontFamily: typography.display,
        fontSize: "clamp(28px, 3.2vw, 40px)",
        fontWeight: 500,
        letterSpacing: "-.025em",
        lineHeight: 1.2,
      },
      h2: {
        fontFamily: typography.display,
        fontSize: "clamp(23px, 2.2vw, 28px)",
        fontWeight: 500,
        letterSpacing: "-.015em",
        lineHeight: 1.25,
      },
      h3: {
        fontFamily: typography.body,
        fontWeight: 600,
        letterSpacing: "-.015em",
        lineHeight: 1.4,
      },
      body1: { fontSize: typography.size.body, lineHeight: 1.75 },
      body2: { fontSize: typography.size.ui, lineHeight: 1.7 },
      caption: { fontSize: typography.size.meta, lineHeight: 1.6 },
      button: {
        fontSize: 14,
        fontWeight: 600,
        textTransform: "none",
        letterSpacing: "-.01em",
      },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ":root": {
            colorScheme: dark ? "dark" : "light",
            ...Object.fromEntries(
              Object.entries(p).map(([key, value]) => ["--" + key, value]),
            ),
            "--shadow": "var(--shadow-panel)",
            "--font-body": typography.body,
            "--font-ui": typography.body,
            "--font-display": typography.display,
            "--text-body": `${typography.size.body}px`,
            "--text-ui": `${typography.size.ui}px`,
            "--text-meta": `${typography.size.meta}px`,
            "--text-card-title": `${typography.size.card}px`,
            "--text-section-title": "clamp(23px, 2.2vw, 28px)",
            "--text-page-title": "clamp(28px, 3.2vw, 40px)",
            "--motion-duration": `${duration}ms`,
            "--motion-easing": motion.easing,
          },
        },
      },
      MuiButtonBase: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: {
            "&.Mui-focusVisible": {
              outline: "2px solid " + p.green,
              outlineOffset: 3,
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minHeight: 42,
            borderRadius: 10,
            padding: "10px 17px",
            gap: 8,
            transition: surfaceTransition,
            "@media (pointer: coarse)": { minHeight: 44 },
          },
          sizeSmall: {
            minHeight: 36, padding: "7px 12px", fontSize: 14,
            "@media (pointer: coarse)": { minHeight: 44 },
          },
          sizeLarge: { minHeight: 48, padding: "12px 22px", fontSize: 14 },
          outlined: {
            borderColor: "transparent",
            backgroundColor: p.surface,
            boxShadow: "var(--shadow-control)",
            "&:hover": {
              borderColor: "transparent",
              backgroundColor: p.subtle,
              boxShadow: "var(--shadow-control-hover)",
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            width: 40,
            height: 40,
            borderRadius: 11,
            color: p.muted,
            transition: surfaceTransition,
            "@media (pointer: coarse)": { width: 44, height: 44 },
            "&:hover": { backgroundColor: p.subtle, color: p.green },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: 46,
            fontSize: 15,
            borderRadius: 10,
            backgroundColor: p.surface,
            boxShadow: "var(--shadow-control)",
            transition: surfaceTransition,
            "&:hover:not(.Mui-focused) .MuiOutlinedInput-notchedOutline": {
              borderColor: "transparent",
            },
            "&.Mui-focused": {
              boxShadow: "0 0 0 3px " + (dark ? "#c1dca114" : "#28563c0c"),
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderWidth: 1,
              borderColor: p.green,
            },
          },
          input: { padding: "12px 14px" },
          notchedOutline: { borderColor: "transparent" },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          input: { "@media (max-width: 680px)": { fontSize: 16 } },
        },
      },
      MuiInputLabel: { styleOverrides: { root: { fontSize: 16 } } },
      MuiTextField: { defaultProps: { variant: "outlined", size: "small" } },
      MuiSelect: {
        defaultProps: { variant: "outlined", size: "small" },
        styleOverrides: {
          select: {
            fontSize: 15,
            padding: "12px 14px",
            "@media (max-width: 680px)": { fontSize: 16 },
          },
        },
      },
      MuiDatePicker: { defaultProps: { format: "DD.MM.YYYY" } },
      MuiTimePicker: { defaultProps: { ampm: false, format: "HH:mm" } },
      MuiDateTimePicker: {
        defaultProps: { ampm: false, format: "DD.MM.YYYY HH:mm", timeSteps: { minutes: 1 } },
      },
      MuiPickersOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: 46,
            fontSize: 15,
            borderRadius: 10,
            backgroundColor: p.surface,
            boxShadow: "var(--shadow-control)",
            transition: surfaceTransition,
            "&:hover:not(.Mui-focused):not(.Mui-error) .MuiPickersOutlinedInput-notchedOutline": {
              borderColor: "transparent",
            },
            "&.Mui-focused:not(.Mui-error)": {
              boxShadow: "0 0 0 3px " + (dark ? "#c1dca114" : "#28563c0c"),
            },
            "&.Mui-focused:not(.Mui-error) .MuiPickersOutlinedInput-notchedOutline": {
              borderWidth: 1,
              borderColor: p.green,
            },
          },
          sectionsContainer: { padding: "12px 0" },
          notchedOutline: { borderColor: "transparent" },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiChip: {
        defaultProps: { size: "small" },
        styleOverrides: {
          root: {
            borderRadius: 6,
            backgroundColor: p.subtle,
            color: p.muted,
            fontSize: 13,
            fontWeight: 500,
            height: 28,
          },
          label: { paddingInline: 9 },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: { height: 5, borderRadius: 5, backgroundColor: p.line },
          bar: {
            borderRadius: 5,
            backgroundColor: p.green,
            transition: "transform var(--motion-duration) var(--motion-easing)",
          },
        },
      },
      MuiCollapse: { defaultProps: { timeout: duration } },
      MuiAccordion: {
        defaultProps: { slotProps: { transition: { timeout: duration } } },
      },
      MuiPopover: { defaultProps: { transitionDuration: duration } },
      MuiTableCell: {
        styleOverrides: {
          root: {
            padding: "12px 16px",
            fontSize: 14,
            lineHeight: 1.6,
            borderBottomColor: p.line,
          },
          head: {
            fontSize: 13,
            fontWeight: 600,
            color: p.muted,
            backgroundColor: p.subtle,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 20,
            border: 0,
            boxShadow: "var(--shadow-dialog)",
            "@media (max-width: 600px)": {
              margin: 16,
              width: "calc(100% - 32px)",
              maxHeight: "calc(100% - 32px)",
            },
          },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontFamily: typography.body,
            fontSize: 21,
            fontWeight: 600,
            padding: "24px 24px 16px",
          },
        },
      },
      MuiDialogContent: { styleOverrides: { root: { padding: 24 } } },
      MuiMenu: {
        defaultProps: { disableScrollLock: true, transitionDuration: duration },
        styleOverrides: {
          paper: {
            border: 0,
            borderRadius: 14,
            padding: 5,
            boxShadow: "var(--shadow-popover)",
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: { minHeight: 44, borderRadius: 8, fontSize: 14, gap: 10 },
        },
      },
      MuiTooltip: {
        defaultProps: {
          enterDelay: 500,
          slotProps: { transition: { timeout: duration } },
        },
        styleOverrides: {
          tooltip: {
            borderRadius: 8,
            padding: "7px 11px",
            fontSize: 13,
            backgroundColor: dark ? "#e5eddd" : "#243c30",
            color: dark ? "#243c30" : "#fff",
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            fontSize: 14,
            lineHeight: 1.6,
            alignItems: "center",
          },
        },
      },
    },
  });
}
