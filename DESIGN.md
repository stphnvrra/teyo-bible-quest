# TEYO Bible Quest design system

The frontend uses a light, game-inspired interface with navy typography, calm blue-gray surfaces and gold highlights. The source of truth for tokens and shared shell styles is `src/app/globals.css`.

## Color and type

| Role | Color | Usage |
| --- | --- | --- |
| Background | `#EEF2F7` | App canvas |
| Surface | `#FFFFFF` | Cards, forms and question panels |
| Navy | `#17264A` | Text and illustrated hero panels |
| Secondary text | `#43516B` | Supporting copy |
| Primary | `#246BC2` | Actions and focus treatment |
| Gold | `#FFD43B` | Quest highlights and rewards |
| Danger | `#B52C3B` | Errors and destructive actions |
| Border | `#D3DDE9` | Dividers and card edges |

Fredoka is used for display headings and Nunito Sans for body text. The wordmark remains text-based until an official logo is supplied. Use semantic color tokens for new components and pair status colors with text or icons.

## Layout

Phones use bottom navigation with an accessible More dialog. At 768px the shell switches to a compact navigation rail and at 1024px it expands to a labeled sidebar. Cards and forms reflow with available space. The shared collection hero, route skeletons and game frame maintain consistent spacing and loading states.

## Interaction and accessibility

Use links for navigation and buttons for actions. Keep visible keyboard focus, meaningful control names and generous touch targets. Native dialogs provide focus containment and Escape dismissal. Motion is brief and respects the reduced-motion preference. Game feedback includes text alongside color and icon cues.

## Artwork

Existing quest-world and reward artwork provides visual identity. Use artwork selectively in hero panels and keep decorative images hidden from assistive technology when adjacent text conveys their meaning.
