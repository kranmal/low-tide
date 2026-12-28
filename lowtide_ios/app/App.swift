import UIKit

@main
final class App: UIResponder, UIApplicationDelegate {
  func application(_ app: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: nil, sessionRole: session.role)
    c.delegateClass = Scene.self
    return c
  }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  private let game = Game()

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let scene = scene as? UIWindowScene else { return }
    let w = UIWindow(windowScene: scene)
    w.overrideUserInterfaceStyle = .dark
    w.rootViewController = game
    w.makeKeyAndVisible()
    window = w
  }

  func sceneDidBecomeActive(_ scene: UIScene) { game.wakeSound() }
}
