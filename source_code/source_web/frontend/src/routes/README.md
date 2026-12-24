# Route CineMatch

TanStack Router ánh xạ file route sang URL. Các route gọi thành phần trang trong `src/pages`.

| File | URL |
| --- | --- |
| `__root.tsx` | Layout gốc và Outlet |
| `index.tsx` | `/` |
| `explore.tsx` | `/explore` |
| `for-you.tsx` | `/for-you` |
| `movie.$id.tsx` | `/movie/:id` |
| `history.tsx` | `/history` |
| `favorites.tsx` | `/favorites` |
| `login.tsx` | `/login` |
| `register.tsx` | `/register` |
| `profile.tsx` | `/profile` |
| `forgot-password.tsx` | `/forgot-password` |
| `about.tsx` | `/about` |

`../routeTree.gen.ts` là đầu ra tự động của TanStack Router.
