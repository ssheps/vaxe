const languages = { ru: "Русский", en: "English", vi: "Tiếng Việt" };

/** Picks an option of our own list the way a person does. */
export async function pick(page, field, name) {
  await field.click();
  await page
    .getByRole("option", {
      name: (languages[name] ?? name).replace(" · ", " "),
    })
    .click();
  // The city that opens under the pointer would answer to it: the sun smiles.
  await page.mouse.move(0, 0);
}
