import "@testing-library/jest-dom";

// The timeline needs IntersectionObserver, which the test browser doesn't have.
window.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
