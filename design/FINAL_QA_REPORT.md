# Final QA

READY FOR HUMAN APPROVAL - NOT DEPLOYED

| Check | Result |
| --- | --- |
| Type check | 0 errors |
| Unit tests | 55 of 55 pass |
| Browser tests, desktop and phone | 5.0: all 36 front-end tests pass on the build machine. The full set runs in CI on the pull request |
| Sizes reviewed | 1920x1080, 1536x640, 1440x900, 1024x768, 768x1024, 390x844, 360x740, 360x640 |
| Sideways scrolling | None at 360, 390, 768, 1024, 1920 |
| Text contrast | Last measured for 2.0: WCAG AA on the pages checked (home, three project pages, 404) at 1440 and 390 |
| Reduced motion and no graphics card | Reviewed and covered by tests |
| Weight of the homepage | Last measured for 2.0: about 840 KB before compression, script 150 KB compressed |
| Script cost while scrolling | Last measured for 2.0: about 2 ms a frame, without the graphics card's share |

An independent reviewer listed 15 findings. All were acted on; for the diagrams the layout changed instead of the node lettering.

Not tested: frame rate on a real graphics card, Safari and Firefox, and sending a real message.

Screenshots are in `design/qa/`.
