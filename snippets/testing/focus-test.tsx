it('moves focus to the expected element', async () => {
    const user = userEvent.setup();

    render(<Component />);

    await user.tab();

    expect(document.activeElement).toHaveAttribute('data-testid', 'target');
});
