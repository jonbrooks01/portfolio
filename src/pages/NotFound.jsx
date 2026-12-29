import Header from "../components/Header";

export default function NotFound() {
  return (
    <div className="case-head not-found">
      <header><Header /></header>
      <main id="main" className="wrap">
        <h1>Page not found</h1>
        <p className="intro">That address doesn't match anything here. <a href="/">Go to the home page</a></p>
      </main>
    </div>
  );
}
