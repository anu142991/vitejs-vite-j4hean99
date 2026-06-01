import './App.css';
import { useState, useEffect } from 'react';
import app, { auth } from './firebase';

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
} from 'firebase/firestore';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const db = getFirestore(app);

function App() {
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('darkMode') === 'true'
  );

  const [page, setPage] = useState('dashboard');

  const [diameter, setDiameter] = useState('');
  const [length, setLength] = useState('');
  const [bars, setBars] = useState('');
  const [result, setResult] = useState(0);

  const [clength, setCLength] = useState('');
  const [cwidth, setCWidth] = useState('');
  const [cdepth, setCDepth] = useState('');
  const [concreteResult, setConcreteResult] = useState(0);

  const [projectName, setProjectName] = useState('');
  const [item, setItem] = useState('');
  const [qty, setQty] = useState('');
  const [rate, setRate] = useState('');

  const [boqItems, setBoqItems] = useState<any[]>([]);
  const [savedProjects, setSavedProjects] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('high');

  const [projectCount, setProjectCount] = useState(0);
  const [totalEstimation, setTotalEstimation] = useState(0);
  const [materialCost, setMaterialCost] = useState(0);

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);

  const grandTotal = boqItems.reduce(
    (sum, item) => sum + item.total,
    0
  );

  const addBOQItem = () => {
    const newItem = {
      projectName,
      item,
      qty,
      rate,
      total: Number(qty) * Number(rate),
    };

    setBoqItems([...boqItems, newItem]);

    setMessage('Item Added Successfully!');

    setItem('');
    setQty('');
    setRate('');

    setTimeout(() => {
      setMessage('');
    }, 2000);
  };

  const deleteItem = (index: number) => {
    const updatedItems = boqItems.filter(
      (_, i) => i !== index
    );

    setBoqItems(updatedItems);
  };

  const editItem = (index: number) => {
    const selectedItem = boqItems[index];

    setProjectName(selectedItem.projectName);
    setItem(selectedItem.item);
    setQty(selectedItem.qty);
    setRate(selectedItem.rate);

    deleteItem(index);
  };

  const saveBOQToFirebase = async () => {
    try {
      await addDoc(collection(db, 'boqData'), {
        projectName,
        items: boqItems,
        grandTotal,
        createdAt: new Date(),
        userEmail: user.email,
      });

      alert('BOQ Saved Successfully!');

      fetchProjects();

    } catch (error) {
      console.error(error);
      alert('Error saving BOQ');
    }
  };

  const fetchProjects = async () => {

    if (!user) return;
  
    setLoading(true);
  
    const q = query(
      collection(db, 'boqData'),
      where('userEmail', '==', user.email)
    );
  
    const querySnapshot = await getDocs(q);
  
    const projects = querySnapshot.docs.map(
      (projectDoc) => ({
        id: projectDoc.id,
        ...projectDoc.data(),
      })
    );
  
    

    setSavedProjects(projects);

    setProjectCount(projects.length);

    const total = projects.reduce(
      (sum: number, project: any) =>
        sum + Number(project.grandTotal || 0),
      0
    );

    setTotalEstimation(total);

    setMaterialCost(total * 0.6);

    setLoading(false);
  };

  const deleteProject = async (id: string) => {
    const confirmDelete = window.confirm(
      'Delete this project?'
    );

    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, 'boqData', id));

      fetchProjects();

    } catch (error) {
      console.error(error);
    }
  };

  const calculateSteelWeight = () => {
    const d = parseFloat(diameter);
    const l = parseFloat(length);
    const b = parseFloat(bars);

    const weight =
      ((d * d) / 162) * l * b;

    setResult(weight);
  };

  const calculateConcrete = () => {
    const volume =
      parseFloat(clength || '0') *
      parseFloat(cwidth || '0') *
      parseFloat(cdepth || '0');

    setConcreteResult(volume);
  };

  useEffect(() => {

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {

        setUser(currentUser);

        if (currentUser) {
          fetchProjects();
        }

      }
    );

    return () => unsubscribe();

  }, []);

  const filteredProjects = savedProjects
    .filter((project: any) =>
      project.projectName
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a: any, b: any) => {

      if (sortOrder === 'high') {
        return (
          Number(b.grandTotal) -
          Number(a.grandTotal)
        );
      }

      return (
        Number(a.grandTotal) -
        Number(b.grandTotal)
      );

    });

  const signup = async () => {
    try {

      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

      setUser(userCredential.user);

      alert('Signup Successful');

    } catch (error) {

      console.error(error);

      alert('Signup Failed');

    }
  };

  const login = async () => {
    try {

      const userCredential =
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

      setUser(userCredential.user);

      alert('Login Successful');

    } catch (error) {

      console.error(error);

      alert('Login Failed');

    }
  };

  const logout = async () => {

    await signOut(auth);

    setUser(null);

  };

  return (
    <div
      className="app"
      style={{
        backgroundColor: darkMode
          ? '#121212'
          : '#f4f7fb',

        color: darkMode
          ? 'white'
          : 'black',

        minHeight: '100vh',
      }}
    >

      <div className="sidebar">

        <h2>BuildQuant AI</h2>

        <button
          className="menuButton"
          onClick={() => {

            setDarkMode(!darkMode);

            localStorage.setItem(
              'darkMode',
              (!darkMode).toString()
            );

          }}
        >
          {darkMode
            ? 'Light Mode'
            : 'Dark Mode'}
        </button>

        <button
          className="menuButton"
          onClick={() => setPage('dashboard')}
        >
          Dashboard
        </button>

        <button
          className="menuButton"
          onClick={() => setPage('concrete')}
        >
          Concrete Calculator
        </button>

        <button
          className="menuButton"
          onClick={() => setPage('steel')}
        >
          Steel Calculator
        </button>

        <button
          className="menuButton"
          onClick={() => setPage('boq')}
        >
          BOQ Generator
        </button>

      </div>

      <div className="main">

        {!user ? (

          <div
            style={{
              background: 'white',
              padding: '30px',
              borderRadius: '12px',
              maxWidth: '400px',
              color: 'black',
              margin: '50px auto',
            }}
          >

            <h2>Login / Signup</h2>

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
            />

            <br /><br />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
            />

            <br /><br />

            <button onClick={login}>
              Login
            </button>

            <button
              onClick={signup}
              style={{ marginLeft: '10px' }}
            >
              Signup
            </button>

          </div>

        ) : (

          <>

            <button
              onClick={logout}
              className="button"
              style={{
                float: 'right',
                marginBottom: '20px',
              }}
            >
              Logout
            </button>

            {page === 'dashboard' && (
  <>
    <h1>Dashboard</h1>

    <div
      style={{
        display: 'flex',
        gap: '20px',
        flexWrap: 'wrap',
      }}
    >
      <div
        style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '12px',
          width: '220px',
          color: 'black',
        }}
      >
        <h2>Total Projects</h2>
        <h1>{projectCount}</h1>
      </div>

      <div
        style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '12px',
          width: '220px',
          color: 'black',
        }}
      >
        <h2>Total Estimation</h2>
        <h1>₹{totalEstimation}</h1>
      </div>

      <div
        style={{
          backgroundColor: 'white',
          padding: '30px',
          borderRadius: '12px',
          width: '220px',
          color: 'black',
        }}
      >
        <h2>Material Cost</h2>
        <h1>
          ₹{materialCost.toFixed(0)}
        </h1>
      </div>
    </div>

    <div
      style={{
        width: '100%',
        height: 300,
        background: 'white',
        marginTop: '30px',
        padding: '20px',
        borderRadius: '12px',
      }}
    >
      <h2 style={{ color: 'black' }}>
        Project Cost Overview
      </h2>

      <ResponsiveContainer
        width="100%"
        height="80%"
      >
        <BarChart
          data={[
            {
              name: 'Projects',
              value: projectCount,
            },
            {
              name: 'Estimation',
              value: totalEstimation,
            },
            {
              name: 'Material',
              value: materialCost,
            },
          ]}
        >
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar
            dataKey="value"
            fill="#4f46e5"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </>
)}

            {page === 'concrete' && (
              <>
                <h1>Concrete Calculator</h1>

                <input
                  type="number"
                  placeholder="Length"
                  value={clength}
                  onChange={(e) =>
                    setCLength(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Width"
                  value={cwidth}
                  onChange={(e) =>
                    setCWidth(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Depth"
                  value={cdepth}
                  onChange={(e) =>
                    setCDepth(e.target.value)
                  }
                />

                <br /><br />

                <button
                  className="button"
                  onClick={calculateConcrete}
                >
                  Calculate
                </button>

                <h2>
                  Concrete Volume:
                  {concreteResult.toFixed(2)} m³
                </h2>

                <h2>
                  Cement Bags:
                  {(concreteResult * 6).toFixed(0)}
                </h2>

                <h2>
                  Sand:
                  {(concreteResult * 0.42).toFixed(2)} m³
                </h2>

                <h2>
                  Aggregate:
                  {(concreteResult * 0.84).toFixed(2)} m³
                </h2>
              </>
            )}

            {page === 'steel' && (
              <>
                <h1>Steel Calculator</h1>

                <input
                  type="number"
                  placeholder="Diameter"
                  value={diameter}
                  onChange={(e) =>
                    setDiameter(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Length"
                  value={length}
                  onChange={(e) =>
                    setLength(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Bars"
                  value={bars}
                  onChange={(e) =>
                    setBars(e.target.value)
                  }
                />

                <br /><br />

                <button
                  className="button"
                  onClick={calculateSteelWeight}
                >
                  Calculate
                </button>

                <h2>
                  Total Weight:
                  {result.toFixed(2)} kg
                </h2>

                <h2>
                  Approx Cost:
                  ₹{(result * 65).toFixed(0)}
                </h2>
              </>
            )}

            {page === 'boq' && (
              <>
                <h1>BOQ Generator</h1>

                <input
                  type="text"
                  placeholder="Project Name"
                  value={projectName}
                  onChange={(e) =>
                    setProjectName(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="text"
                  placeholder="Item"
                  value={item}
                  onChange={(e) =>
                    setItem(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Quantity"
                  value={qty}
                  onChange={(e) =>
                    setQty(e.target.value)
                  }
                />

                <br /><br />

                <input
                  type="number"
                  placeholder="Rate"
                  value={rate}
                  onChange={(e) =>
                    setRate(e.target.value)
                  }
                />

                <br /><br />

                <button
                  className="button"
                  onClick={addBOQItem}
                >
                  Add Item
                </button>

                <br /><br />

                <button
                  className="button"
                  onClick={() => setBoqItems([])}
                >
                  Clear All Items
                </button>

                <br /><br />

                <button
                  className="button"
                  onClick={saveBOQToFirebase}
                >
                  Save Project
                </button>

                <br /><br />

                <button
                  className="button"
                  onClick={fetchProjects}
                >
                  Refresh Projects
                </button>

                <br /><br />

                {message && (
                  <p style={{ color: 'green' }}>
                    {message}
                  </p>
                )}

                {loading && (
                  <h3>Loading Projects...</h3>
                )}

                <select
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(e.target.value)
                  }
                >
                  <option value="high">
                    Highest Cost
                  </option>

                  <option value="low">
                    Lowest Cost
                  </option>
                </select>

                <input
                  type="text"
                  placeholder="Search Project..."
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                />

                <h2>Saved Projects</h2>

                {filteredProjects.map(
                  (project, index) => (
                    <div
                      key={index}
                      style={{
                        border: '1px solid gray',
                        padding: '10px',
                        marginTop: '10px',
                        borderRadius: '10px',
                        background: 'white',
                        color: 'black',
                      }}
                    >
                      <h3
                        style={{
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          setProjectName(
                            project.projectName
                          );

                          setBoqItems(project.items);
                        }}
                      >
                        {project.projectName}
                      </h3>

                      <p>
                        Grand Total:
                        Rs. {project.grandTotal}
                      </p>

                      <button
                        onClick={() =>
                          deleteProject(project.id)
                        }
                      >
                        Delete Project
                      </button>
                    </div>
                  )
                )}

                <h2>BOQ Preview</h2>

                <table
                  border={1}
                  cellPadding={10}
                  style={{
                    marginTop: '20px',
                    borderCollapse: 'collapse',
                    width: '100%',
                    background: 'white',
                    color: 'black',
                  }}
                >
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Item</th>
                      <th>Quantity</th>
                      <th>Rate</th>
                      <th>Total</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {boqItems.map((data, index) => (
                      <tr key={index}>
                        <td>{data.projectName}</td>

                        <td>{data.item}</td>

                        <td>{data.qty}</td>

                        <td>Rs. {data.rate}</td>

                        <td>Rs. {data.total}</td>

                        <td>
                          <button
                            onClick={() =>
                              editItem(index)
                            }
                          >
                            Edit
                          </button>

                          <button
                            onClick={() =>
                              deleteItem(index)
                            }
                            style={{
                              marginLeft: '10px',
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>

                  <tfoot>
                    <tr>
                      <td colSpan={4}>
                        <strong>
                          Grand Total
                        </strong>
                      </td>

                      <td>
                        <strong>
                          Rs. {grandTotal}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </>
            )}
            <br /><br />

<button
  className="button"
  onClick={() => {

    const doc = new jsPDF();

    doc.setFontSize(22);
    doc.text('BuildQuant AI', 14, 15);

    doc.setFontSize(12);
    doc.text(
      'BOQ Estimation Report',
      14,
      25
    );

    doc.text(
      `Date: ${new Date().toLocaleDateString()}`,
      14,
      35
    );

    doc.text(
      `Project: ${projectName}`,
      14,
      45
    );

    autoTable(doc, {

      startY: 55,

      head: [[
        'S.No',
        'Item',
        'Quantity',
        'Rate',
        'Total'
      ]],

      body: boqItems.map(
        (data, index) => [
          index + 1,
          data.item,
          data.qty,
          `Rs. ${data.rate}`,
          `Rs. ${data.total}`
        ]
      ),

      foot: [[
        '',
        '',
        '',
        'Grand Total',
        `Rs. ${grandTotal}`
      ]],

      theme: 'grid',

    });

    doc.save('BOQ_Report.pdf');

  }}
>
  Download PDF
</button>

          </>
        )}

      </div>
    </div>
  );
}

export default App;