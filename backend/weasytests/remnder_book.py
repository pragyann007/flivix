from pathlib import Path
from weasyprint import HTML

BASE_DIR = Path(__file__).parent
html_path = BASE_DIR / "book.html"
out_path = BASE_DIR / "out.pdf"

HTML(filename=str(html_path), base_url=str(BASE_DIR)).write_pdf(str(out_path))
print(f"Generated {out_path}")