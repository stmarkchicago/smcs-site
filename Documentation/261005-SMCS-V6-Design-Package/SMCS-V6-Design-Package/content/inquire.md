---
slug: inquire
title: Inquire
description: Tell us about your child and your questions through the inquiry form, and the admissions team at St. Mark Christian School will be in touch to talk with you and arrange a visit.
---
# Inquire (V5 10.14). Speaks to the parent in the second person (ruling F5).
# One primary action: submitting the FACTS inquiry form (the frame below). No page promises instant booking.
# Order: the approved introduction; the FACTS inquiry form; "Not ready to visit yet?" (ruling G5 as
# amended by the V6 brief: no separate form, the inquiry form is also the way to stay in touch);
# What to Expect in the three steps V5 names; the contact block (V5 Part 4); the closing band.

::: hero-page
photo: images/hero-admissions.jpg
alt: A girl in a plaid school jumper writes on a clipboard on the classroom rug, planet cards and a tray of colored beads beside her, while her teacher sits close by.
caption: Final shot: a teacher welcoming a visiting family in a classroom.
photo_position: 50% 45%
label: Admissions
title: Inquire
mockup_note: The frame stands for the school's FACTS inquiry form, embedded from the address held in the site settings (the field still named calendlyUrl), with its session query dropped. A direct-booking tool remains the long-term goal for this page (V5 Part 14); until one is in place nothing on the page offers instant booking.
:::

# Approved introduction, exactly as V5 10.14 gives it; the page's opening paragraph takes the drop cap.
::: prose
background: parchment
dropcap: yes
body: |
  We'd love to get to know your family. Tell us a little about your child and your questions, and our admissions team will be in touch to talk with you and arrange a visit.
:::

# The FACTS inquiry form (V5 10.14 and 13.4). Address: 01 Source Packet/_raw/api-settings.json, session dropped.
::: form-embed
id: inquiry-form
heading: The inquiry form
frame_label: FACTS inquiry form
frame_text: The school's FACTS inquiry form (district SMCB-IL) is embedded here, from sis.factsmgt.com/admissions-parent/inquire.
url: https://sis.factsmgt.com/admissions-parent/inquire?districtCode=SMCB-IL&memberId=18102
height: 520
background: ivory
caption: |
  The form is run by FACTS, the service the school uses for inquiries, applications and tuition. Our [Privacy Policy](/privacy-policy) explains how we use what you send us.
:::

# Ruling G5 as amended by the V6 brief: one short passage, no separate form, occasional notes only, never scarcity.
::: prose
background: parchment
id: stay-in-touch
heading: Not ready to visit yet?
body: |
  You can still send the form: it is also the way to stay in touch with us. We will send you only occasional notes about application dates [[CONFIRM: that families who inquire receive only occasional notes about application dates, and how often; the admissions office]], and you may ask us to stop at any time.
:::

# What to Expect: the three steps as V5 10.14 names them. Step text from V5's introduction, the legacy
# Learn More page and the live Apply page's step two.
::: steps-diagram
heading: What to Expect
background: ivory
[item]
title: Tell us about your family
body: Complete the inquiry form with a little about your child and your questions, whether they are about tuition, our curriculum, or what our classrooms are like.
[item]
title: We will reach out
body: A member of our admissions team will be in touch to answer your questions and to talk with you about your child.
[item]
title: We will invite you to visit
body: We will arrange a personal tour and family conversation, in person or by video call, at a time that suits your family.
link_label: What a visit includes
url: /admissions/visit
:::

# The contact block (V5 Part 4 values).
::: fact-strip
background: parchment
heading: Contact the admissions office
[item]
label: Phone
value: [(630) 986-1100](tel:+16309861100)
[item]
label: Email
value: [admissions@stmarkchristian.school](mailto:admissions@stmarkchristian.school)
[item]
label: Address
value: 15W455 79th St., Burr Ridge, IL 60527
:::

# Closing band: V5's admissions strip with its approved sentence, in the second person as V5 gives it.
::: closing-band
heading: Come and See
text: We'd love to welcome your family for a visit and answer your questions about life at St. Mark's.
photo: images/band-campus.jpg
alt: An aerial view of the white domed church of St. Mark and its grounds.
caption: Final shot: the school entrance or the campus, taken for this band.
inquire_url: /admissions/inquire
visit_url: /admissions/visit
apply_url: /admissions/apply
tuition_url: /admissions/tuition-scholarships
:::
