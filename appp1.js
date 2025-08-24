import React, { useState, useMemo, createContext, useContext } from 'react';

// --- Helper Functions & Mock Data ---

// Mock data for restaurants and their menus
const mockRestaurants = [
  {
    id: 1,
    name: "Punjabi Rasoi",
    cuisine: "North Indian, Mughlai",
    rating: 4.5,
    deliveryTime: "30-35 min",
    priceForTwo: "₹500 for two",
    imageUrl: "https://placehold.co/600x400/f87171/ffffff?text=Punjabi+Rasoi",
    menu: [
      { id: 101, name: "Dal Makhani", price: 250, isVeg: true },
      { id: 102, name: "Butter Chicken", price: 350, isVeg: false },
      { id: 103, name: "Paneer Tikka", price: 280, isVeg: true },
      { id: 104, name: "Garlic Naan", price: 60, isVeg: true },
      { id: 105, name: "Jeera Rice", price: 150, isVeg: true },
    ],
  },
  {
    id: 2,
    name: "Pizza Italia",
    cuisine: "Pizza, Italian, Fast Food",
    rating: 4.2,
    deliveryTime: "25-30 min",
    priceForTwo: "₹800 for two",
    imageUrl: "https://placehold.co/600x400/60a5fa/ffffff?text=Pizza+Italia",
    menu: [
      { id: 201, name: "Margherita Pizza", price: 300, isVeg: true },
      { id: 202, name: "Pepperoni Pizza", price: 400, isVeg: false },
      { id: 203, name: "Veggie Supreme Pizza", price: 350, isVeg: true },
      { id: 204, name: "Garlic Breadsticks", price: 180, isVeg: true },
      { id: 205, name: "Pasta Alfredo", price: 280, isVeg: true },
    ],
  },
  {
    id: 3,
    name: "The Wok House",
    cuisine: "Chinese, Asian",
    rating: 4.7,
    deliveryTime: "35-40 min",
    priceForTwo: "₹700 for two",
    imageUrl: "https://placehold.co/600x400/34d399/ffffff?text=The+Wok+House",
    menu: [
      { id: 301, name: "Hakka Noodles", price: 220, isVeg: true },
      { id: 302, name: "Manchurian (Gravy)", price: 260, isVeg: true },
      { id: 303, name: "Chilli Chicken Dry", price: 320, isVeg: false },
      { id: 304, name: "Spring Rolls", price: 180, isVeg: true },
      { id: 305, name: "Fried Rice", price: 200, isVeg: true },
    ],
  },
    {
    id: 4,
    name: "South Junction",
    cuisine: "South Indian",
    rating: 4.4,
    deliveryTime: "20-25 min",
    priceForTwo: "₹300 for two",
    imageUrl: "https://placehold.co/600x400/fbbf24/ffffff?text=South+Junction",
    menu: [
      { id: 401, name: "Masala Dosa", price: 150, isVeg: true },
      { id: 402, name: "Idli Sambar", price: 120, isVeg: true },
      { id: 403, name: "Vada", price: 80, isVeg: true },
      { id: 404, name: "Rava Upma", price: 100, isVeg: true },
      { id: 405, name: "Filter Coffee", price: 50, isVeg: true },
    ],
  },
];

// --- Gemini API Helper ---
// This function calls the Gemini API with exponential backoff for retries.
const callGeminiAPI = async (prompt, retries = 3, delay = 1000) => {
    // The API key is an empty string; the environment will provide it.
    const apiKey = ""; 
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            // Retry on 429 (Too Many Requests) errors
            if (response.status === 429 && retries > 0) {
                await new Promise(res => setTimeout(res, delay));
                return callGeminiAPI(prompt, retries - 1, delay * 2);
            }
            throw new Error(`API request failed with status ${response.status}`);
        }

        const result = await response.json();
        
        // Safely access the response text
        if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
            return result.candidates[0].content.parts[0].text;
        } else {
            // Handle cases where the response is valid but empty (e.g., safety blocks)
            return "I'm sorry, I couldn't generate a suggestion right now. Please try again.";
        }
    } catch (error) {
        console.error("Gemini API call failed:", error);
        if (retries > 0) {
            // Retry on network or other errors
            await new Promise(res => setTimeout(res, delay));
            return callGeminiAPI(prompt, retries - 1, delay * 2);
        }
        return "There was an error getting a suggestion. Please check the console for details.";
    }
};


// --- SVG Icons ---
const StarIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" /></svg> );
const VegIcon = () => ( <svg className="w-4 h-4 border-2 border-green-500 p-0.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="green"></circle></svg> );
const NonVegIcon = () => ( <svg className="w-4 h-4 border-2 border-red-500 p-0.5" viewBox="0 0 24 24"><polygon points="12 2 22 22 2 22" fill="red"></polygon></svg> );
const ShoppingCartIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg> );
const ArrowLeftIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> );
const PlusIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> );
const MinusIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg> );
const SparkleIcon = ({ className }) => ( <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l1.55 3.55L17.5 7l-3.55 1.55L12 12.5l-1.55-3.55L7 7l3.55-1.55L12 2.5zM5.5 8.5l-1.5 3.5-3.5 1.5 3.5 1.5 1.5 3.5 1.5-3.5 3.5-1.5-3.5-1.5-1.5-3.5zM18.5 12.5l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5 1.5-3.5z" /></svg> );

// --- Context for State Management ---
const AppContext = createContext();

// --- Components ---

const Header = () => {
    const { cart, setView } = useContext(AppContext);
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    return (
        <header className="bg-white shadow-md sticky top-0 z-10 p-4">
            <div className="container mx-auto flex justify-between items-center">
                <h1 className="text-2xl font-bold text-red-600 cursor-pointer" onClick={() => setView({ name: 'restaurantList' })}>FoodDash</h1>
                <button onClick={() => setView({ name: 'cart' })} className="relative">
                    <ShoppingCartIcon className="w-7 h-7 text-gray-700" />
                    {totalItems > 0 && <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{totalItems}</span>}
                </button>
            </div>
        </header>
    );
};

const RestaurantCard = ({ restaurant }) => {
    const { setView } = useContext(AppContext);
    return (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300 cursor-pointer" onClick={() => setView({ name: 'menu', restaurantId: restaurant.id })}>
            <img src={restaurant.imageUrl} alt={restaurant.name} className="w-full h-40 object-cover" onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/600x400/cccccc/ffffff?text=Image+Error'; }} />
            <div className="p-4">
                <h3 className="text-lg font-semibold truncate">{restaurant.name}</h3>
                <p className="text-gray-600 text-sm truncate">{restaurant.cuisine}</p>
                <div className="flex justify-between items-center mt-3 text-sm">
                    <div className="flex items-center bg-green-600 text-white px-2 py-0.5 rounded-md"><StarIcon className="w-4 h-4 mr-1" /><span>{restaurant.rating}</span></div>
                    <span>{restaurant.deliveryTime}</span>
                    <span>{restaurant.priceForTwo}</span>
                </div>
            </div>
        </div>
    );
};

const RestaurantList = () => {
    const { restaurants } = useContext(AppContext);
    return (
        <div className="container mx-auto p-4">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Restaurants Near You</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{restaurants.map(r => <RestaurantCard key={r.id} restaurant={r} />)}</div>
        </div>
    );
};

const MenuItem = ({ item }) => {
    const { cart, addToCart, removeFromCart } = useContext(AppContext);
    const cartItem = cart.find(cartItem => cartItem.id === item.id);
    const quantity = cartItem ? cartItem.quantity : 0;
    return (
        <div className="flex justify-between items-center py-4 border-b">
            <div className="flex items-start">{item.isVeg ? <VegIcon /> : <NonVegIcon />}<div className="ml-3"><h4 className="font-semibold text-gray-800">{item.name}</h4><p className="text-gray-600">₹{item.price}</p></div></div>
            <div className="flex items-center">
                {quantity > 0 ? (<div className="flex items-center border border-red-500 rounded-md"><button onClick={() => removeFromCart(item.id)} className="px-2 py-1 text-red-500"><MinusIcon className="w-4 h-4" /></button><span className="px-3 py-1 text-red-500 font-bold">{quantity}</span><button onClick={() => addToCart(item)} className="px-2 py-1 text-red-500"><PlusIcon className="w-4 h-4" /></button></div>) : (<button onClick={() => addToCart(item)} className="px-4 py-1 border border-red-500 text-red-500 font-semibold rounded-md hover:bg-red-500 hover:text-white transition-colors">ADD</button>)}
            </div>
        </div>
    );
};

// Menu View with Gemini-powered suggestions
const Menu = ({ restaurantId }) => {
    const { restaurants, setView } = useContext(AppContext);
    const [isLoading, setIsLoading] = useState(false);
    const [suggestion, setSuggestion] = useState('');
    const restaurant = restaurants.find(r => r.id === restaurantId);

    const handleGetSuggestion = async () => {
        setIsLoading(true);
        setSuggestion('');
        const menuString = restaurant.menu.map(item => item.name).join(', ');
        const prompt = `You are a helpful food recommender. A user is at the restaurant '${restaurant.name}' which serves ${restaurant.cuisine}. The menu includes: ${menuString}. The user wants a recommendation. Please suggest one or two dishes and briefly explain why they are a good choice. Keep the response friendly and concise (under 50 words).`;
        const result = await callGeminiAPI(prompt);
        setSuggestion(result);
        setIsLoading(false);
    };

    if (!restaurant) return <div className="text-center p-8">Restaurant not found.</div>;

    return (
        <div className="container mx-auto p-4">
            <button onClick={() => setView({ name: 'restaurantList' })} className="flex items-center text-gray-600 mb-4 hover:text-gray-900"><ArrowLeftIcon className="w-5 h-5 mr-2" />Back to Restaurants</button>
            <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 mb-4">
                    <div><h2 className="text-3xl font-bold text-gray-800">{restaurant.name}</h2><p className="text-gray-500">{restaurant.cuisine}</p></div>
                    <div className="flex items-center mt-2 sm:mt-0 bg-green-600 text-white px-3 py-1 rounded-md text-lg"><StarIcon className="w-5 h-5 mr-1" /><span>{restaurant.rating}</span></div>
                </div>
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-xl font-bold text-gray-700">Menu</h3>
                        <button onClick={handleGetSuggestion} disabled={isLoading} className="flex items-center bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-4 py-2 rounded-lg shadow-md hover:from-purple-600 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                            <SparkleIcon className="w-5 h-5 mr-2" />
                            {isLoading ? 'Thinking...' : 'Help Me Choose'}
                        </button>
                    </div>
                    { (isLoading || suggestion) && (
                        <div className="p-4 mb-4 bg-indigo-50 border-l-4 border-indigo-500 rounded-r-lg">
                            <h4 className="font-bold text-indigo-800">✨ AI Suggestion</h4>
                            <p className="text-indigo-700 mt-1">{isLoading ? 'Getting a recommendation for you...' : suggestion}</p>
                        </div>
                    )}
                    {restaurant.menu.map(item => <MenuItem key={item.id} item={item} />)}
                </div>
            </div>
        </div>
    );
};

// Cart View with Gemini-powered pairing suggestions
const Cart = () => {
    const { cart, addToCart, removeFromCart, clearCart, setView } = useContext(AppContext);
    const [isLoading, setIsLoading] = useState(false);
    const [pairing, setPairing] = useState('');
    const totalAmount = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

    const handleGetPairing = async () => {
        setIsLoading(true);
        setPairing('');
        const cartItemsString = cart.map(item => `${item.quantity}x ${item.name}`).join(', ');
        const prompt = `You are a helpful food pairing assistant. A user has the following items in their cart: ${cartItemsString}. From a typical restaurant menu, what drink or side dish would you recommend to go with this meal? Explain your choice briefly. Keep the response under 40 words.`;
        const result = await callGeminiAPI(prompt);
        setPairing(result);
        setIsLoading(false);
    };

    if (cart.length === 0) {
        return (
            <div className="container mx-auto p-8 text-center">
                <ShoppingCartIcon className="w-24 h-24 mx-auto text-gray-300" />
                <h2 className="text-2xl font-bold mt-4 text-gray-700">Your Cart is Empty</h2>
                <p className="text-gray-500 mt-2">Add items from a restaurant's menu to see them here.</p>
                <button onClick={() => setView({ name: 'restaurantList' })} className="mt-6 bg-red-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors">See Restaurants</button>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4">
            <button onClick={() => setView({ name: 'restaurantList' })} className="flex items-center text-gray-600 mb-4 hover:text-gray-900"><ArrowLeftIcon className="w-5 h-5 mr-2" />Back</button>
            <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-center border-b pb-4 mb-4"><h2 className="text-2xl font-bold text-gray-800">Your Order</h2><button onClick={clearCart} className="text-red-500 hover:underline">Clear Cart</button></div>
                <div className="space-y-4">{cart.map(item => (<div key={item.id} className="flex justify-between items-center"><div className="flex items-center">{item.isVeg ? <VegIcon /> : <NonVegIcon />}<span className="ml-3 font-medium text-gray-700">{item.name}</span></div><div className="flex items-center"><div className="flex items-center border border-gray-300 rounded-md"><button onClick={() => removeFromCart(item.id)} className="px-2 py-1 text-gray-600"><MinusIcon className="w-4 h-4" /></button><span className="px-3 py-1 font-bold text-gray-800">{item.quantity}</span><button onClick={() => addToCart(item)} className="px-2 py-1 text-gray-600"><PlusIcon className="w-4 h-4" /></button></div><span className="w-20 text-right font-semibold text-gray-800">₹{item.price * item.quantity}</span></div></div>))}</div>
                
                {/* Gemini Pairing Feature */}
                <div className="mt-6">
                    <button onClick={handleGetPairing} disabled={isLoading} className="w-full flex items-center justify-center bg-gradient-to-r from-green-400 to-blue-500 text-white px-4 py-2 rounded-lg shadow-md hover:from-green-500 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                        <SparkleIcon className="w-5 h-5 mr-2" />
                        {isLoading ? 'Thinking...' : 'Find a Perfect Pairing'}
                    </button>
                    { (isLoading || pairing) && (
                        <div className="p-4 mt-4 bg-blue-50 border-l-4 border-blue-500 rounded-r-lg">
                            <h4 className="font-bold text-blue-800">✨ AI Pairing Suggestion</h4>
                            <p className="text-blue-700 mt-1">{isLoading ? 'Finding a great match for your meal...' : pairing}</p>
                        </div>
                    )}
                </div>

                <div className="mt-8 border-t pt-4">
                    <h3 className="text-lg font-semibold mb-2">Bill Details</h3>
                    <div className="flex justify-between text-gray-600"><p>Item Total</p><p>₹{totalAmount}</p></div>
                    <div className="flex justify-between text-gray-600"><p>Delivery Fee</p><p>₹50</p></div>
                    <div className="flex justify-between text-gray-600 border-b pb-2"><p>Taxes and Charges</p><p>₹{Math.round(totalAmount * 0.18)}</p></div>
                    <div className="flex justify-between font-bold text-xl mt-2"><p>To Pay</p><p>₹{totalAmount + 50 + Math.round(totalAmount * 0.18)}</p></div>
                </div>
                <button onClick={() => setView({ name: 'orderConfirmation' })} className="w-full mt-6 bg-red-600 text-white py-3 rounded-lg font-bold text-lg hover:bg-red-700 transition-colors">Place Order (Cash on Delivery)</button>
            </div>
        </div>
    );
};

const OrderConfirmation = () => {
    const { setView, clearCart } = useContext(AppContext);
    const handleNewOrder = () => { clearCart(); setView({ name: 'restaurantList' }); };
    return (
        <div className="container mx-auto p-8 text-center flex flex-col items-center justify-center h-[calc(100vh-150px)]">
            <svg className="w-24 h-24 text-green-500 mb-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" /></svg>
            <h2 className="text-3xl font-bold text-gray-800">Order Placed Successfully!</h2>
            <p className="text-gray-600 mt-2">Thank you for your order. Your food is on its way.</p>
            <p className="text-gray-600 mt-1">Please keep <span className="font-semibold">cash ready for delivery</span>.</p>
            <button onClick={handleNewOrder} className="mt-8 bg-red-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors">Place Another Order</button>
        </div>
    );
};

// Main App Component
export default function App() {
    const [view, setView] = useState({ name: 'restaurantList' });
    const [cart, setCart] = useState([]);
    const [restaurants] = useState(mockRestaurants);

    const addToCart = (item) => { setCart(prevCart => { const existingItem = prevCart.find(cartItem => cartItem.id === item.id); if (existingItem) { return prevCart.map(cartItem => cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem ); } else { return [...prevCart, { ...item, quantity: 1 }]; } }); };
    const removeFromCart = (itemId) => { setCart(prevCart => { const existingItem = prevCart.find(cartItem => cartItem.id === itemId); if (existingItem && existingItem.quantity > 1) { return prevCart.map(cartItem => cartItem.id === itemId ? { ...cartItem, quantity: cartItem.quantity - 1 } : cartItem ); } else { return prevCart.filter(cartItem => cartItem.id !== itemId); } }); };
    const clearCart = () => { setCart([]); };

    const contextValue = { view, setView, cart, setCart, addToCart, removeFromCart, clearCart, restaurants };

    const renderView = () => {
        switch (view.name) {
            case 'menu': return <Menu restaurantId={view.restaurantId} />;
            case 'cart': return <Cart />;
            case 'orderConfirmation': return <OrderConfirmation />;
            case 'restaurantList': default: return <RestaurantList />;
        }
    };

    return (
        <AppContext.Provider value={contextValue}>
            <div className="bg-gray-50 min-h-screen font-sans">
                <Header />
                <main>{renderView()}</main>
            </div>
        </AppContext.Provider>
    );
}
