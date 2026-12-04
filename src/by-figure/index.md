---
layout: base.njk
title: "כתבים לפי ייחוס"
description: "מפתח הדמויות והייחוסים שבאוצר הכתבים: חיבורים ומסורות לפי הדמויות שאליהן הם קשורים."
draft: false
bodyClass: figure-index-page
permalink: /by-figure/
---

<div class="text-main category-listing">
  <header class="text-header">
    <p class="text-header__eyebrow">מפתח הדמויות והייחוסים</p>
    <h1>לפי דמות וייחוס</h1>
    <p>בחרו דמות כדי לעיין בחיבורים ובמסורות שנקשרו בשמה — בייחוס, בסיפור, בחזון או במסורת שהועברה בשמה.</p>
  </header>

  <section class="figure-index-shelf" aria-label="רשימת דמויות וייחוסים">
    <div class="figure-index-grid">
      {% for figureKey in figureCatalogKeys %}
        {% set figureStatus = libraryStats.figureStatus[figureKey] %}
        <a class="figure-index-person" data-figure-key="{{ figureKey }}" href="{{ ('/by-figure/' + figureKey + '/') | url }}">
          <strong>{{ figures[figureKey] or figureKey }}</strong>
          <small>{% if figureStatus and figureStatus.published > 0 %}לעיון{% elif figureStatus and figureStatus.inPrep > 0 %}בהכנה{% else %}למפתח{% endif %} ←</small>
        </a>
      {% endfor %}
    </div>
  </section>
</div>
