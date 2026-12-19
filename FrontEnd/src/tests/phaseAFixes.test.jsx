import React from "react";
import { describe, test, expect } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { SafeImage } from "../components/ui/SafeImage";
import HeroSection from "../components/HomePageComponent/HeroSection";

describe("Phase A UX & Performance Fixes", () => {
  test("SafeImage resets status when src changes and sets decoding='async'", () => {
    const { container, rerender } = render(
      <SafeImage src="https://example.com/a.jpg" alt="Product A" fetchPriority="high" />,
    );
    const imgA = container.querySelector("img");
    expect(imgA).toBeTruthy();
    expect(imgA.getAttribute("decoding")).toBe("async");
    expect(imgA.getAttribute("fetchpriority")).toBe("high");

    fireEvent.load(imgA);
    expect(imgA.className).toContain("opacity-100");

    // Changing src should reset status back to loading (opacity-0) until new image loads
    rerender(<SafeImage src="https://example.com/b.jpg" alt="Product B" />);
    const imgB = container.querySelector("img");
    expect(imgB).toBeTruthy();
    expect(imgB.getAttribute("src")).toBe("https://example.com/b.jpg");
    expect(imgB.className).toContain("opacity-0");

    fireEvent.load(imgB);
    expect(imgB.className).toContain("opacity-100");
  });

  test("SafeImage recovers from error when src changes to a valid image", () => {
    const { container, rerender } = render(
      <SafeImage src="https://example.com/broken.jpg" alt="Broken" />,
    );
    const broken = container.querySelector("img");
    fireEvent.error(broken);
    expect(container.querySelector("img")).toBeNull();

    rerender(<SafeImage src="https://example.com/fixed.jpg" alt="Fixed" />);
    const fixed = container.querySelector("img");
    expect(fixed).toBeTruthy();
    expect(fixed.getAttribute("src")).toBe("https://example.com/fixed.jpg");
  });

  test("HeroSection sets eager loading and fetchPriority='high' on flagship LCP image", () => {
    const homeData = {
      products: [
        {
          id: 1,
          slug: "macbook-pro-m4",
          name: "MacBook Pro M4",
          basePrice: 45000000,
          image: "https://example.com/macbook.webp",
        },
      ],
      flashSale: [],
      categories: [],
    };

    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <HeroSection homeData={homeData} loading={false} />
        </MemoryRouter>
      </I18nextProvider>,
    );

    const img = screen.getByAltText("MacBook Pro M4");
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(img.getAttribute("fetchpriority")).toBe("high");
  });
});
