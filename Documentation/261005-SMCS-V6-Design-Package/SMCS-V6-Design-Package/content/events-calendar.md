---
slug: events-calendar
title: Events & Calendar
description: The school events, annual Gala and parish feast days that mark the year at St. Mark Christian School in Burr Ridge, gathered in one calendar.
---
# Events & Calendar (V5 10.19). Speaks in the school's voice (ruling F5).
# Order as V5 10.19 gives it: filter bar; Gala feature block; The Liturgical Calendar; upcoming events list;
# monthly calendar; Admissions strip. Subscribe and add to calendar are dropped until a real mailing list
# exists (Fr. Theo, 4 October 2026). An opening paragraph (drafted seed text) carries the drop cap.
# Text sources: V5 for the title, sub-headline, filter labels and block rules; 01 Source Packet/_drafted/events-seed.md for
# the opening paragraph, The Liturgical Calendar, the five sample events and the Gala block text.
# Every sample event begins with the line "SAMPLE ENTRY - replace before launch" (shown as the card's top line).

::: hero-page
photo: images/hero-community.jpg
alt: Teachers, parents and children in blue school shirts stand together in front of a small red schoolhouse, with grain silos and pumpkins behind them, on a sunny autumn day.
caption: Final shot: families and teachers together at a school event, taken under the written media policy.
photo_position: 50% 55%
label: Community
title: Events & Calendar
subheadline: School events, the annual Gala, and the parish feast days that mark our year.
mockup_note: |
  The Gala block is shown in its announced state, with placeholders. Its state is one CMS setting with three values. Announced (as shown): the heading, a short text, the date and time, the venue, a Register button and a sponsorship line. Thank-you (after the event, until the next Gala is announced): the heading "With thanks to the sponsors of the Gala," this text: The school gives thanks to the sponsors, donors, volunteers and guests who made this year's Gala possible. Their generosity stands behind the students and teachers of St. Mark Christian School. Then the sponsor list [[CONFIRM: sponsor names, grouped by level, each approved by the sponsor; school administration]], with no photograph of children. Hidden (no Gala announced and no thank-you due): nothing appears, and there is no Gala item in the menu. The Gala filter shows only while a Gala event is listed, so it is hidden here. Whether a 14px Crimson Cross marks the feast days is still open (V5 Parts 7 and 14), so no marker is shown. Every entry below is a sample, and the calendar grid is a sample month.
:::

# Opening paragraph (drafted seed text) with the drop cap.
::: prose
background: parchment
dropcap: yes
body: |
  School events and the feasts of the Church are gathered here in one calendar, so that the rhythm of our year can be seen at a glance. Entries are posted as their dates are confirmed.
:::

# The filter bar (V5 10.19), labels only in the mockups: All Events is active; the Gala label shows whenever the
# Gala block is in its announced state (Fr. Theo, 4 October 2026) and is hidden in the other two states.
::: filter-bar
name: Filter the events
[item]
label: All Events
active: yes
[item]
label: Gala
hidden: yes
[item]
label: Parish Feast Days
[item]
label: School Events
[item]
label: No School
:::

# The Gala feature block, announced state (V5 10.19; seed section 3, state 1). One primary button (Register); the
# sponsorship line carries its confirmation in place of a second button.
::: seasonal
id: gala
state: announced
eyebrow: The annual Gala
heading: The St. Mark Christian Gala
photo: images/hero-about.jpg
alt: A bright room with white bookshelves along the walls and long tables with dark blue chairs.
caption: Final shot: guests at the Gala dinner, adults only, taken at the next Gala under the written media policy.
photo_position: 50% 88%
image_side: left
arch: yes
background: ivory
button_label: Register
button_url: [[CONFIRM: the Gala registration link for this year's event; school administration]]
button_style: dhb
body: |
  The annual Gala brings the school community together for an evening of dinner, celebration and generosity in support of the school's students and teachers. Families, friends and neighbors of St. Mark's are invited.

  **Date and time:** [[CONFIRM: the date of this year's Gala; school administration]] at [[CONFIRM: the start time of this year's Gala; school administration]]

  **Venue:** [[CONFIRM: the venue of this year's Gala; school administration]]

  **Sponsorship:** Businesses, families and friends who wish to stand behind the evening are invited to sponsor it. [[CONFIRM: this year's sponsorship levels, their benefits and the sponsorship link; school administration]]
:::

# The Liturgical Calendar (V5's section name; paragraph from the drafted seed text).
::: prose
background: parchment
heading: The Liturgical Calendar
body: |
  The Coptic Orthodox Church keeps its own year, and the school year at St. Mark's is kept within it. Daily prayer, the Scriptures, the Divine Liturgy with the feasts and fasts of the Church, and the lives of the saints give the school's days their shape, and the feasts listed here stand beside the school's own dates as one calendar. Pascha, the Feast of the Resurrection, moves from year to year; the dates of the feasts on this page follow the parish calendar.
:::

# The upcoming events list: the five sample events of the seed, plus Holy Week and the Feast of St. Mark added on
# Fr. Theo's ruling of 30 September 2026 (the dates computed from the Church's reckoning and marked for the parish office).
# No sample says that the school closes or holds a service on a feast.
::: card-list
id: upcoming-events
heading: Upcoming events
background: ivory
[item]
meta: SAMPLE ENTRY - replace before launch
title: Feast of the Cross
body: |
  *Parish Feast Day · 27 September 2026*

  The Church keeps the Feast of the Cross with the Divine Liturgy, giving thanks for the Cross of Christ. The youngest children at the school learn the Sign of the Cross among their first prayers, and the Church gives the Cross a feast of its own.
link_label: How the Church worships
url: /formation/our-orthodox-faith#how-we-worship
[item]
meta: SAMPLE ENTRY - replace before launch
title: Feast of the Nativity
body: |
  *Parish Feast Day · 7 January 2027*

  The Church celebrates the birth of Christ with the Divine Liturgy, at the close of the fast that prepares for it. In the classrooms the feast is met through the Bible stories, hymns and icons that run through the school year.
link_label: How the Church worships
url: /formation/our-orthodox-faith#how-we-worship
[item]
meta: SAMPLE ENTRY - replace before launch
title: Feast of Theophany
body: |
  *Parish Feast Day · 19 January 2027*

  The Church celebrates the Baptism of Christ in the Jordan, the feast on which the Holy Trinity is made known, with the Divine Liturgy. The Bible stories the children hear through the school year reach one of their great scenes here.
link_label: How the Church worships
url: /formation/our-orthodox-faith#how-we-worship
[item]
meta: SAMPLE ENTRY - replace before launch
title: Holy Week and the Feast of the Resurrection
body: |
  *Parish observance · 25 April to 2 May 2027*

  From Palm Sunday to the Feast of the Resurrection, the Feast of Feasts, the Church keeps Holy Week with morning and evening services every day. School is in session, and the children attend the services the school arranges.
link_label: How the Church worships
url: /formation/our-orthodox-faith#how-we-worship
[item]
meta: SAMPLE ENTRY - replace before launch
title: Feast of St. Mark the Apostle
body: |
  *Parish Feast Day · 8 May 2027*

  The Church keeps the feast of St. Mark the Apostle and Evangelist, who brought the Gospel to Egypt and founded the Church of Alexandria, with the Divine Liturgy. The school that bears his name keeps his day with the parish.
link_label: How the Church worships
url: /formation/our-orthodox-faith#how-we-worship
[item]
meta: SAMPLE ENTRY - replace before launch
title: Parent-teacher conferences
body: |
  *School Event* [[CONFIRM: the date of the parent-teacher conferences; school administration]]

  Parents and teachers meet to speak about each child's daily learning, accomplishments and areas of continued growth. The conferences are one of the ways the school keeps its families close to the classroom.
link_label: Staying connected
url: /community/school-families#staying-connected
[item]
meta: SAMPLE ENTRY - replace before launch
title: No school: winter break
body: |
  *No School* [[CONFIRM: the dates of the winter break; school administration]]

  Classes do not meet during the winter break. The first school day after the break is [[CONFIRM: the first school day after the winter break; school administration]].

  [[CONFIRM: where the Family resources link on this entry leads (the School Families page, Family Resources section, is the working choice); school administration]]
link_label: Family resources
url: /community/school-families#family-resources
:::

# The monthly calendar: January 2027 as a static sample month (the live calendar is the CMS's). The marked
# days carry an entry in the list above.
::: calendar
id: monthly-calendar
heading: Monthly calendar
intro: January 2027, shown as a sample month. Days in bold carry an entry in the list above.
background: parchment
month: 2027-01
[item]
day: 7
label: Nativity
[item]
day: 19
label: Theophany
:::

# Admissions strip (V5 Part 8, element 13), in the school's voice as on the homepage.
::: closing-band
heading: Come and See
text: We'd love to welcome families for a visit and answer their questions about life at St. Mark's.
photo: images/band-campus.jpg
alt: An aerial view of the white domed church of St. Mark and its grounds.
caption: Final shot: the school entrance or the campus, taken for this band.
inquire_url: /admissions/inquire
visit_url: /admissions/visit
apply_url: /admissions/apply
tuition_url: /admissions/tuition-scholarships
:::
