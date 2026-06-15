#set document(title: "$title$")

#set page(
  width: $pagewidth$,
  height: $pageheight$,
  margin: (top: $margintop$, bottom: $marginbottom$, left: $marginleft$, right: $marginright$),
  numbering: "1",
)

#set text(font: "$bodyfont$", size: 10pt, lang: "en")
#set par(justify: true, leading: 0.62em)
#show heading: set text(font: "$headingfont$", weight: "regular")
#show raw: set text(font: "$monofont$")
#show heading.where(level: 1): it => { pagebreak(weak: true); v(0.5em); it; v(0.6em) }

// --- Cover ---
#page(numbering: none)[
  #align(center + horizon)[
    #text(font: "$headingfont$", size: 26pt)[$title$]
  ]
]

// --- Table of contents ---
#page(numbering: none)[
  #text(font: "$headingfont$", size: 16pt)[Contents]
  #v(0.6em)
  #outline(title: none, depth: 1)
]

// --- Body ---
$body$

// --- Colophon ---
#pagebreak()
#page(numbering: none)[
  #align(center + horizon)[
    #text(size: 9pt, style: "italic")[$colophon$]
  ]
]
