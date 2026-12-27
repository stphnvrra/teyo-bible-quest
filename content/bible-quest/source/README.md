# Scripture source

The offline verse index is derived from the World English Bible Protestant
(US English, 66 books), a public-domain translation. It is used for reference
and passage checks. Questions and explanations must be written independently.

- Publisher and edition information: https://worldenglish.bible/
- Public-domain terms: https://www.ebible.org/engwebp/copyright.htm
- Archive: https://ebible.org/Scriptures/engwebp_usfm.zip
- Archive SHA-256: `b9d3c346ca744451a0061599d800125107ac5ffbfda0a45cbb3a068e3c00c003`
- Rebuild with `node scripts/content/build-webp-source.mjs /path/to/engwebp_usfm.zip`.
  The script requires the pinned archive and the system unzip command.

The publisher may update its archive. Review changes to the edition and checksum
before replacing the index. The index contains WEB text, not NIV text. A valid
reference only establishes that the passage exists. Editorial review must also
check whether it supports the answer and explanation.
