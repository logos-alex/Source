---
layout: base.njk
title: "לפי ייחוס"
description: "מפתח הייחוסים שבאוצר: חיבורים וסיפורים המיוחסים לדמויות מקראיות ולמסורות הקשורות בהן."
draft: false
bodyClass: figure-index-page
permalink: /by-figure/
---

<div class="text-main category-listing">
  <header class="text-header">
    <p class="text-header__eyebrow">מפתח הייחוסים</p>
    <h1>לפי ייחוס</h1>
    <p>בחרו ייחוס כדי לעיין בחיבורים ובמסורות שנקשרו בו — ביצירה המיוחסת לדמות, בסיפור על אודותיה או במסורת שנמסרה בשמה.</p>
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
