# Table Template

```tsx
<table>
    <caption>{caption}</caption>
    <thead>
        <tr>
            {columns.map((column) => (
                <th
                    key={column.key}
                    scope='col'
                >
                    {column.label}
                </th>
            ))}
        </tr>
    </thead>
    <tbody>
        {rows.map((row) => (
            <tr key={row.id}>{/* cells */}</tr>
        ))}
    </tbody>
</table>
```
