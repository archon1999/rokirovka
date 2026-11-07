# Frontend UI

- Use Material UI components for all interface controls: `TextField`/`InputBase`, `Select`/`MenuItem`, `Checkbox`, `Radio`, `Switch`, `Slider`, buttons, tabs, dialogs, menus, and progress indicators.
- Use MUI X `DatePicker`, `TimePicker`, or `DateTimePicker` for dates and times. Do not use native `date`, `time`, or `datetime-local` inputs. The application already provides the Day.js adapter and Uzbek localization in `src/app/providers/DateLocalization.tsx`.
- Use the shared `Disclosure` component or MUI `Accordion` for expandable content.
- Group form controls with `FormControl` and `FormLabel`. Preserve labels, validation, keyboard access, and disabled states.
- Use real MUI components in loading states as well. Do not imitate a component by assigning `Mui*-root` classes to ordinary elements.
- Keep theme defaults and overrides in `src/app/theme/createAppTheme.ts`, including the MUI X input appearance. Check changed controls in light/dark themes and desktop/mobile layouts.
- Semantic content/layout markup and the specialized chessboard renderer can remain HTML/SVG. MUI components may render native elements internally.
