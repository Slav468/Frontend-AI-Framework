# Next.js Route Handler Template

```ts
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const data = await getData();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
```

Validate inputs and authorize protected operations.
