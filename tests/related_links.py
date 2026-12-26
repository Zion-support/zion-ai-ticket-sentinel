"""Ticket Sentinel: disclose English reference links on translated pages."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase, main

ROOT = Path(__file__).resolve().parents[1]
LABELS = {
    "pt": "Outros apps da Zion (links em inglês)",
    "es": "Otras aplicaciones de Zion (enlaces en inglés)",
    "fr": "Autres applications Zion (liens en anglais)",
    "de": "Weitere Zion-Apps (Links auf Englisch)",
}
REFS = [
    "tools/",
    "maintenance-ticket-triage/",
    "zion-ai-help-desk/",
    "sla-breach-predictor/",
    "zion-ai-incident-responder/",
]
BASE = "https://ziontechgroup.com/"


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_details = False
        self.in_summary = False
        self.summary = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "details":
            self.in_details = True
        if tag == "summary" and self.in_details:
            self.in_summary = True
        if tag == "a" and self.in_details:
            self.links.append((attrs.get("href"), attrs.get("lang"), attrs.get("hreflang")))

    def handle_endtag(self, tag):
        if tag == "summary":
            self.in_summary = False
        if tag == "details":
            self.in_details = False

    def handle_data(self, data):
        if self.in_summary:
            self.summary.append(data)


class LocalizedReferences(TestCase):
    def test_english_reference_group_preserves_destinations_and_declares_language(self):
        for locale, label in LABELS.items():
            with self.subTest(locale=locale):
                parser = References()
                parser.feed((ROOT / locale / "index.html").read_text(encoding="utf-8"))
                self.assertEqual("".join(parser.summary), label)
                self.assertEqual(parser.links, [(BASE + route, "en", "en") for route in REFS])


if __name__ == "__main__":
    main()
