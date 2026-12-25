import React from "react";
import Header from "./components/Header";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import Experience from "./components/Experience";
import Footer from "./components/Footer";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Projects />
        <Skills />
        <Experience />
      </main>
      <Footer />
    </>
  );
}
