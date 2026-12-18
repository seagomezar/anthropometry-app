import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { UserList, formatUserGender } from "./UserList";
import { UserCreate } from "./UserCreate";
import { validateUserEdit, transformUserEdit } from "./UserEdit";
import { UserShow } from "./UserShow";
import {
  AdminContext,
  ListContextProvider,
  ResourceContextProvider,
  RecordContextProvider,
} from "react-admin";
import mediaQuery from "css-mediaquery";
import { setFeatureEnabled, resetFeatures } from "../../config/features";
import { i18nProvider } from "../../Providers/i18nProvider";
import { vintageTheme } from "../../theme/vintageTheme";
import { verifyPassword } from "../../Utils/cryptoUtils";

function createMatchMedia(width) {
  return (query) => ({
    matches: mediaQuery.match(query, { width }),
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  });
}

const mockUsers = [
  {
    id: 1,
    firstname: "John",
    lastname: "Doe",
    email: "john@example.com",
    phone: "123-456-7890",
    address: "123 Main St",
    birthday: "1990-01-01",
    gender: true,
    nutritionist_id: 1,
    created_at: "2023-01-01",
    updated_at: "2023-01-01",
  },
  {
    id: 2,
    firstname: "Jane",
    lastname: "Perez",
    email: "jane@example.com",
    phone: "987-654-3210",
    address: "456 Elm St",
    birthday: "1995-02-01",
    gender: false,
    nutritionist_id: 1,
    created_at: "2023-01-01",
    updated_at: "2023-01-01",
  },
];

const renderWithTheme = (component, isSmall = false) => {
  window.matchMedia = createMatchMedia(isSmall ? 400 : 1200);
  return render(
    <AdminContext
      i18nProvider={i18nProvider}
      dataProvider={{
        getList: () => Promise.resolve({ data: mockUsers, total: mockUsers.length }),
        getMany: () => Promise.resolve({ data: [{ id: 1, firstname: "Dr", lastname: "House" }], total: 1 }),
        getOne: () => Promise.resolve({ data: mockUsers[0] }),
      }}
    >
      <ThemeProvider theme={vintageTheme}>
        <ResourceContextProvider value="user">
          <ListContextProvider
            value={{
              basePath: "/user",
              data: mockUsers.reduce((acc, user) => ({ ...acc, [user.id]: user }), {}),
              ids: mockUsers.map((user) => user.id),
              loaded: true,
            }}
          >
            {component}
          </ListContextProvider>
        </ResourceContextProvider>
      </ThemeProvider>
    </AdminContext>
  );
};

describe("Users Module (UserList, UserEdit, UserShow)", () => {
  beforeAll(() => {
    window.matchMedia = createMatchMedia(window.innerWidth);
  });

  beforeEach(() => {
    resetFeatures();
  });

  test("renders table with localized gender labels on large screens", async () => {
    renderWithTheme(<UserList />, false);

    await screen.findByText("John");
    await screen.findByText("Doe");
    await screen.findByText("john@example.com");
    await screen.findByText("Masculino");

    await screen.findByText("Jane");
    await screen.findByText("Perez");
    await screen.findByText("jane@example.com");
    await screen.findByText("Femenino");

    // Raw boolean strings must never appear
    expect(screen.queryByText("true")).not.toBeInTheDocument();
    expect(screen.queryByText("false")).not.toBeInTheDocument();

    // Table container exposes a keyboard-focusable region landmark
    const tableRegion = screen.getByRole("region", {
      name: /Registro Histórico de Sujetos/i,
    });
    expect(tableRegion).toHaveAttribute("tabIndex", "0");
  });

  test("formatUserGender handles boolean false/true and F/M strings", () => {
    const t = (key, opts) => (key === "myroot.male" ? "Masculino" : key === "myroot.female" ? "Femenino" : opts?._ || key);
    expect(formatUserGender(true, t)).toBe("Masculino");
    expect(formatUserGender(false, t)).toBe("Femenino");
    expect(formatUserGender("M", t)).toBe("Masculino");
    expect(formatUserGender("F", t)).toBe("Femenino");
    expect(formatUserGender("male", t)).toBe("Masculino");
    expect(formatUserGender("female", t)).toBe("Femenino");
  });

  test("gates + Medición button in UserList behind measurement feature flag", async () => {
    setFeatureEnabled("measurement", false);
    renderWithTheme(<UserList />, false);

    await screen.findByText("John");
    expect(screen.queryByText("+ Medición")).not.toBeInTheDocument();
  });

  test("gates Nueva Medición header button in UserShow behind measurement feature flag", async () => {
    setFeatureEnabled("measurement", false);
    render(
      <AdminContext
        i18nProvider={i18nProvider}
        dataProvider={{
          getOne: () => Promise.resolve({ data: mockUsers[0] }),
          getMany: () => Promise.resolve({ data: [{ id: 1, firstname: "Dr", lastname: "House" }] }),
          getManyReference: () => Promise.resolve({ data: [], total: 0 }),
        }}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="user">
            <RecordContextProvider value={mockUsers[0]}>
              <UserShow id={1} />
            </RecordContextProvider>
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    await screen.findByText(/John Doe/i);
    expect(screen.queryByText("Nueva Medición")).not.toBeInTheDocument();
    // Calendar date "1990-01-01" renders without UTC-west off-by-one drift to 1989
    const timeEl = document.querySelector('time[datetime="1990-01-01"]');
    expect(timeEl).toBeInTheDocument();
    expect(timeEl.textContent).toContain("1990");
    expect(timeEl.textContent).not.toContain("1989");
  });

  test("renders cards with user information, explicit gender, and quick actions on small screens", async () => {
    renderWithTheme(<UserList />, true);
    await screen.findByText("John Doe");
    await screen.findByText("Jane Perez");
    await screen.findByText("jane@example.com");
    await screen.findByText("john@example.com");
    expect(screen.getByText(/Masculino · 1990-01-01/i)).toBeInTheDocument();
    expect(screen.getByText(/Femenino · 1995-02-01/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /\+ Medición/i })).toHaveLength(2);
  });

  test("UserCreate renders firstname -> lastname -> gender in consistent order", async () => {
    window.matchMedia = createMatchMedia(390);
    render(
      <MemoryRouter
        initialEntries={["/user/create"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AdminContext
          i18nProvider={i18nProvider}
          dataProvider={{
            getList: () => Promise.resolve({ data: [], total: 0 }),
            create: () => Promise.resolve({ data: { id: 99 } }),
          }}
        >
          <ThemeProvider theme={vintageTheme}>
            <ResourceContextProvider value="user">
              <UserCreate />
            </ResourceContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    const firstnameInput = await screen.findByLabelText(/Nombre/i);
    const lastnameInput = screen.getByLabelText(/Apellido/i);
    const genderInput = screen.getByRole("combobox", { name: /Género/i });

    expect(
      firstnameInput.compareDocumentPosition(lastnameInput) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      lastnameInput.compareDocumentPosition(genderInput) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  test("UserEdit validates password confirmation and strips confirm_password + hashes password in transform", async () => {
    expect(validateUserEdit({ password: "", confirm_password: "" })).toEqual({});
    expect(
      validateUserEdit({ password: "Secret123!", confirm_password: "Different" })
    ).toHaveProperty("confirm_password");
    expect(
      validateUserEdit({ password: "Secret123!", confirm_password: "Secret123!" })
    ).toEqual({});

    // Blank password -> deletes both confirm_password and blank password
    const cleanNoPwd = await transformUserEdit({
      firstname: "Ana",
      password: "   ",
      confirm_password: "",
    });
    expect(cleanNoPwd).toEqual({ firstname: "Ana" });
    expect("confirm_password" in cleanNoPwd).toBe(false);
    expect("password" in cleanNoPwd).toBe(false);

    // Non-empty password -> deletes confirm_password and hashes password
    const cleanWithPwd = await transformUserEdit({
      firstname: "Ana",
      password: "NewSecurePassword1!",
      confirm_password: "NewSecurePassword1!",
    });
    expect("confirm_password" in cleanWithPwd).toBe(false);
    expect(cleanWithPwd.password).not.toBe("NewSecurePassword1!");
    expect(await verifyPassword("NewSecurePassword1!", cleanWithPwd.password)).toBe(true);
  });

  test("SafeList prevents FilterLiveForm unmount flush from hijacking row navigation within debounce window", async () => {
    window.matchMedia = createMatchMedia(375);
    render(
      <MemoryRouter
        initialEntries={["/user"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AdminContext
          i18nProvider={i18nProvider}
          dataProvider={{
            getList: () =>
              Promise.resolve({ data: mockUsers, total: mockUsers.length }),
            getMany: () =>
              Promise.resolve({
                data: [{ id: 1, firstname: "Dr", lastname: "House" }],
                total: 1,
              }),
            getOne: () => Promise.resolve({ data: mockUsers[0] }),
          }}
        >
          <ThemeProvider theme={vintageTheme}>
            <ResourceContextProvider value="user">
              <Routes>
                <Route path="/user" element={<UserList />} />
                <Route
                  path="/user/:id/show"
                  element={<div data-testid="user-show-route">Patient Detail</div>}
                />
              </Routes>
            </ResourceContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    const patientCard = await screen.findByText("John Doe");
    const searchInput = screen.getByLabelText("Buscar");

    // Type into debounced search input and immediately navigate before 500ms debounce fires
    fireEvent.change(searchInput, { target: { value: "John" } });
    fireEvent.click(patientCard);

    expect(await screen.findByTestId("user-show-route")).toBeInTheDocument();
    // Flush macrotasks to ensure no post-unmount setTimeout(navigate, 0) redirects back to /user
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(screen.getByTestId("user-show-route")).toBeInTheDocument();
  });
});
