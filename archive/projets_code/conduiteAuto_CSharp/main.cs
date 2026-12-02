using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using MySql.Data.MySqlClient;
using System.Windows.Forms;

namespace ado_autoecole
{
    public partial class Form1 : Form
    {
        public Form1()
        {
            InitializeComponent();
        }

        // Déclaration globale de la connexion
        MySqlConnection cnx;

        // Chargement de la form pour la connexion à la base de données
        private void Form1_Load_1(object sender, EventArgs e)
        {
            string server = "localhost";
            string database = "auto_ecole";
            string uid = "root";
            string password = "";

            try
            {
                // Convert Zero Datetime=True enleve les erreur de date vide
                string chaineConnexion = "SERVER=" + server + ";" +
                                         "DATABASE=" + database + ";" +
                                         "UID=" + uid + ";" +
                                         "PASSWORD=" + password + ";" +
                                         "Convert Zero Datetime=True;";

                cnx = new MySqlConnection(chaineConnexion);
                cnx.Open();
                MessageBox.Show("Connecté sur " + cnx.DataSource + " --> " + cnx.Database + " | État = " + cnx.State);
            }
            catch (Exception exception)
            {
                string message = "Erreur de connexion à la base de données : \n\n" + exception.Message;
                string titre = "Connexion base de données";
                MessageBox.Show(message, titre);
                this.Close();
            }
        }

        // Bouton bas gauche — afficher les noms des élèves dans une ListBox
        private void get_eleve_txt_Click(object sender, EventArgs e)
        {
            string req = "SELECT nom FROM eleve";
            MySqlCommand cmd = new MySqlCommand(req, cnx);

            try
            {
                MySqlDataReader dr = cmd.ExecuteReader();
                listBox1.Items.Clear(); // ✅ Évite les doublons si on clique plusieurs fois
                while (dr.Read())
                {
                    listBox1.Items.Add(dr.GetString(0));
                }
                dr.Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur DataReader : " + ex.Message);
            }
        }

        // Bouton — afficher les élèves dans un ComboBox
        private void get_eleve_select_Click(object sender, EventArgs e)
        {
            string sql = "SELECT * FROM eleve";
            MySqlCommand com = new MySqlCommand(sql, cnx);

            try
            {
                MySqlDataReader dr = com.ExecuteReader();
                DataTable dt = new DataTable();
                dt.Load(dr);
                dr.Close();
                comboBox1.DataSource = dt;
                comboBox1.ValueMember = "code";
                comboBox1.DisplayMember = "nom";
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur ComboBox : " + ex.Message);
            }
        }

        // Bouton bas droit — afficher les élèves dans une DataGridView
        private void get_eleve_combo_Click(object sender, EventArgs e)
        {
            string sql = "SELECT * FROM eleve";
            MySqlCommand com = new MySqlCommand(sql, cnx);

            try
            {
                MySqlDataReader dr = com.ExecuteReader();
                DataTable dt = new DataTable();
                dt.Load(dr);
                dr.Close();
                dataGridView1.DataSource = dt;
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur DataGridView : " + ex.Message);
            }
        }

        // Bouton haut gauche — afficher le nombre total des élèves
        private void nbr_eleve_Click(object sender, EventArgs e)
        {
            string sql = "SELECT COUNT(*) AS totale FROM eleve";
            MySqlCommand com = new MySqlCommand(sql, cnx);

            try
            {
                MySqlDataReader dr = com.ExecuteReader();
                DataTable dt = new DataTable();
                dt.Load(dr);
                dr.Close();
                label1.Text = "Nombre total des élèves : " + dt.Rows[0]["totale"].ToString();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur COUNT : " + ex.Message);
            }
        }

        // Bouton — ouvrir le formulaire d'ajout d'un élève
        private void add_student_Click(object sender, EventArgs e)
        {
            (new Add_student()).Show();
            this.Hide();
        }

        private void Form1_FormClosing(object sender, FormClosingEventArgs e)
        {
            System.Windows.Forms.Application.Exit();
        }
    }
}