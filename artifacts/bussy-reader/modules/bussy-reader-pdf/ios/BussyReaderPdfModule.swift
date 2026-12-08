import ExpoModulesCore
import PDFKit
import UIKit

public class BussyReaderPdfModule: Module {
  private var documents: [String: PDFDocument] = [:]

  public func definition() -> ModuleDefinition {
    Name("BussyReaderPdf")

    OnDestroy {
      self.documents.removeAll()
    }

    AsyncFunction("open") { (uriString: String) throws -> [String: Any] in
      let url: URL
      if let parsed = URL(string: uriString), parsed.scheme != nil {
        url = parsed
      } else {
        url = URL(fileURLWithPath: uriString)
      }
      guard let document = PDFDocument(url: url) else {
        throw NSError(domain: "BussyReaderPdf", code: 2, userInfo: [NSLocalizedDescriptionKey: "The PDF could not be opened."])
      }
      let id = UUID().uuidString
      self.documents[id] = document
      return ["id": id, "pageCount": document.pageCount]
    }

    AsyncFunction("renderPage") { (sessionId: String, pageIndex: Int, maxWidth: Int, maxHeight: Int) throws -> String in
      guard let document = self.documents[sessionId], let page = document.page(at: pageIndex) else {
        throw NSError(domain: "BussyReaderPdf", code: 3, userInfo: [NSLocalizedDescriptionKey: "The PDF page is unavailable."])
      }
      let bounds = page.bounds(for: .cropBox)
      let scale = min(CGFloat(maxWidth) / max(bounds.width, 1), CGFloat(maxHeight) / max(bounds.height, 1))
      let size = CGSize(width: max(1, bounds.width * min(scale, 2.5)), height: max(1, bounds.height * min(scale, 2.5)))
      let renderer = UIGraphicsImageRenderer(size: size)
      let image = renderer.image { context in
        UIColor.white.setFill()
        context.fill(CGRect(origin: .zero, size: size))
        context.cgContext.saveGState()
        context.cgContext.scaleBy(x: size.width / max(bounds.width, 1), y: size.height / max(bounds.height, 1))
        page.draw(with: .cropBox, to: context.cgContext)
        context.cgContext.restoreGState()
      }
      guard let data = image.pngData() else {
        throw NSError(domain: "BussyReaderPdf", code: 4, userInfo: [NSLocalizedDescriptionKey: "The PDF page could not be rendered."])
      }
      return data.base64EncodedString()
    }

    AsyncFunction("getPageText") { (sessionId: String, pageIndex: Int) throws -> String in
      guard let page = self.documents[sessionId]?.page(at: pageIndex) else {
        throw NSError(domain: "BussyReaderPdf", code: 5, userInfo: [NSLocalizedDescriptionKey: "The PDF page is unavailable."])
      }
      return page.string?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    AsyncFunction("close") { (sessionId: String) in
      self.documents.removeValue(forKey: sessionId)
    }
  }
}