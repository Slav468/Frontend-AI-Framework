function ProductCard({ product }) {
    return (
        <article className='card'>
            <img src={product.image} />
            <div
                className='badge'
                onClick={() => addToWishlist(product)}
            >
                ❤ В избранное
            </div>
            <h3>{product.title}</h3>
            <p className='price'>{product.price}</p>
            <input
                type='number'
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                min='1'
                max='10'
            />
            <button className='buy'>Купить</button>
        </article>
    );
}
