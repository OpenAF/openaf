import Foundation
import WebKit
import AppKit

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let web = WKWebView(frame:NSRect(x:0,y:0,width:1500,height:1000))
let lib = try String(contentsOfFile:CommandLine.arguments[1],encoding:.utf8)
let source = try String(contentsOfFile:"flows.md",encoding:.utf8)
let flows = source.components(separatedBy:"```mermaid\n").dropFirst().map { $0.components(separatedBy:"```")[0] }
let js = String(data:try JSONSerialization.data(withJSONObject:flows), encoding:.utf8)!
class Delegate: NSObject, WKNavigationDelegate {
 func webView(_ view:WKWebView,didFinish navigation:WKNavigation!) {
   view.evaluateJavaScript(lib + "\n; true") { _,error in
      if let error = error { print(error); exit(1) }
      view.callAsyncJavaScript("mermaid.initialize({startOnLoad:false,htmlLabels:false,flowchart:{htmlLabels:false}}); const out=[]; for (const [i,v] of \(js).entries()) out.push((await mermaid.render('diagram'+i,v)).svg);return out;",arguments:[:],in:nil,in:.page) { result in
        switch result {
        case .success(let value):
           let images = value as! [String]
           for (i,s) in images.enumerated() { try! s.write(toFile:"flow-\(i+1).svg",atomically:true,encoding:.utf8) }
           print(images.count)
           exit(0)
        case .failure(let err):print(err);exit(1)
        }
      }
   }
 }
}
let delegate = Delegate()
web.navigationDelegate = delegate
web.loadHTMLString("<html><body></body></html>",baseURL:nil)
DispatchQueue.main.asyncAfter(deadline:.now()+90){ exit(2) }
app.run()
