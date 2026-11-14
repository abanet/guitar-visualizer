// Une varios PDF en uno con PDFKit (sin dependencias). Uso: swift unir-pdf.swift salida.pdf a.pdf b.pdf ...
import Foundation
import PDFKit

let a = CommandLine.arguments
let out = PDFDocument()
for f in a.dropFirst(2) {
  guard let d = PDFDocument(url: URL(fileURLWithPath: f)) else { fatalError("no se puede abrir \(f)") }
  for i in 0..<d.pageCount { out.insert(d.page(at: i)!, at: out.pageCount) }
}
out.write(to: URL(fileURLWithPath: a[1]))
