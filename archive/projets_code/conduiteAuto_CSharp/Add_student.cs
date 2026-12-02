using MySql.Data.MySqlClient;
using Mysqlx.Crud;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using static System.Windows.Forms.VisualStyles.VisualStyleElement;


// read only 
// pour les champs pas modifiable, comme ça l'utilisateur ne peut pas les modifier mais le programme oui

namespace ado_autoecole
{
    public partial class Add_student : Form
    {
        public Add_student()
        {
            InitializeComponent();
        }

        // declaration global de la connection
        MySqlConnection cnx;

        // variable pour la verification des champs
        bool nom_verif = false;
        bool prenom_verif = false;
        bool rue_verif = false;
        bool ville_verif = false;
        bool code_postal_verif = false;


        // valeur pour simuler un read only dans le date time picker via un event valuechanged
        // valeur verif pour passer en mode read only ou non
        bool delete = false;

        // initialisation par defaut pour rentrée dans le max et min du date time picker
        DateTime naissance_value = DateTime.Today;
        DateTime inscription_value = DateTime.Today;



        private void Add_student_Load(object sender, EventArgs e)
        {

            // ouverture de la connexion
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
                                         "PASSWORD=" + password + ";";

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



        // ajout manuelle de wagner
        private void button1_Click(object sender, EventArgs e)
        {
            string sql = "INSERT INTO `eleve` (`code`, `nom`, `prenom`, `dateNaissance`, `dateInscription`, `adresseRue`, `ville`, `codePostal`, `nbHeuresConduite`) VALUES (NULL, 'wagner', 'leo', '2006-01-15', '2026-01-05', 'bvgfvc', 'ggggggf', '68000', '10');";
            MySqlCommand cmd = new MySqlCommand(sql, cnx);
            cmd.ExecuteNonQuery();

            MessageBox.Show("Wagner ajouter");
        }


        // radio button pour choisir entre ajouter et modifier un eleve
        private void add_student_radio_Click(object sender, EventArgs e)
        {
            delete = false;

            // modification de l'affichage pour le mode ajout
            submit.Text = "Ajouter un eleve";
            label_select_student.Hide();
            update_student_combo.Hide();

            // nettoyage des champs
            nom.Clear();
            prenom.Clear();
            rue.Clear();
            ville.Clear();
            code_postal.Clear();
            heure_conduite.Value = 0;
            naissance.Value = DateTime.Today.AddYears(-15);
            inscription.Value = DateTime.Today;

            // activation des champs
            nom.ReadOnly = false;
            prenom.ReadOnly = false;
            rue.ReadOnly = false;
            ville.ReadOnly = false;
            code_postal.ReadOnly = false;
            heure_conduite.ReadOnly = false;
        }


        // radio pour mettre a jour un eleve
        private void update_studentradio_Click(object sender, EventArgs e)
        {
            delete = false;

            // seul option trouvé pour assemblé nom et prénom via un contact en ayant un espace et tiret
            string sql = "SELECT code, CONCAT(nom, ' - ', prenom) AS nom_complet FROM eleve";
            MySqlCommand com = new MySqlCommand(sql, cnx);

            try
            {
                MySqlDataReader dr = com.ExecuteReader();
                DataTable dt = new DataTable();
                dt.Load(dr);
                dr.Close();
                update_student_combo.DataSource = dt;
                update_student_combo.ValueMember = "code";
                update_student_combo.DisplayMember = "nom_complet";
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur ComboBox : " + ex.Message);
            }


            update_student_combo.Show();
            label_select_student.Show();
            submit.Text = "Modifier eleve";
            nom.ReadOnly = false;
            prenom.ReadOnly = false;
            rue.ReadOnly = false;
            ville.ReadOnly = false;
            code_postal.ReadOnly = false;
            heure_conduite.ReadOnly = false;
        }

        private void delete_radio_CheckedChanged(object sender, EventArgs e)
        {
            nom.ReadOnly = true;
            prenom.ReadOnly = true;
            rue.ReadOnly = true;
            ville.ReadOnly = true;
            code_postal.ReadOnly = true;
            heure_conduite.ReadOnly = true;

            delete = true;

            //naissance.ReadOnly = true;
            //inscription.ReadOnly = true;


            string sql = "SELECT code, CONCAT(nom, ' - ', prenom) AS nom_complet FROM eleve";
            MySqlCommand com = new MySqlCommand(sql, cnx);

            try
            {
                MySqlDataReader dr = com.ExecuteReader();
                DataTable dt = new DataTable();
                dt.Load(dr);
                dr.Close();
                update_student_combo.DataSource = dt;
                update_student_combo.ValueMember = "code";
                update_student_combo.DisplayMember = "nom_complet";
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erreur ComboBox : " + ex.Message);
            }


            update_student_combo.Show();
            label_select_student.Show();
            submit.Text = "Supprimer un eleve";
        }

        // bouton pour ajouter ou modifier un eleve, en fonction de la selection des radio buttons
        private void submit_Click(object sender, EventArgs e)
        {
            if (add_student_radio.Checked)
            {
                if (nom_verif && prenom_verif && rue_verif && ville_verif && code_postal_verif)
                {
                    try
                    {
                        // Insertion de l'élève


                        string sql = "INSERT INTO `eleve` (`code`, `nom`, `prenom`, `dateNaissance`, `dateInscription`, `adresseRue`, `ville`, `codePostal`, `nbHeuresConduite`) VALUES " +
                                     "(NULL,'" + nom.Text + "', '" + prenom.Text + "', '" + naissance.Value.ToString("yyyy-MM-dd") +
                                     "', '" + inscription.Value.ToString("yyyy-MM-dd") + "', '" + rue.Text + "', '" +
                                     ville.Text + "', '" + code_postal.Text + "', '" + heure_conduite.Value.ToString(System.Globalization.CultureInfo.InvariantCulture) + "')";

                        MySqlCommand cmd = new MySqlCommand(sql, cnx);
                        cmd.ExecuteNonQuery();


                        // suppression de texte box etc...
                        nom.Clear();
                        prenom.Clear();
                        rue.Clear();
                        ville.Clear();
                        code_postal.Clear();
                        heure_conduite.Value = 0;
                        naissance.Value = DateTime.Today.AddYears(-15);
                        inscription.Value = DateTime.Today;
                    }
                    catch (Exception exception)
                    {
                        MessageBox.Show($"Une erreur est survenue : {exception.Message}", "Erreur",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error);
                        Console.WriteLine(exception);
                    }


                }
                else
                {
                    MessageBox.Show("Vous avez pas tout rempli selon les contrainte demander", "Avertissement",
                        MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }
            }
            else if (update_studentradio.Checked)
            {
                if (nom_verif && prenom_verif && rue_verif && ville_verif && code_postal_verif)
                {
                    try
                    {
                        DataRowView row = (DataRowView)update_student_combo.SelectedItem;
                        int code = Convert.ToInt32(row["code"]);

                        string sql = "UPDATE eleve SET nom='" + nom.Text + "', prenom='" + prenom.Text +
                                     "', dateNaissance='" + naissance.Value.ToString("yyyy-MM-dd") +
                                     "', dateInscription='" + inscription.Value.ToString("yyyy-MM-dd") +
                                     "', adresseRue='" + rue.Text +
                                     "', ville='" + ville.Text +
                                     "', codePostal='" + code_postal.Text +
                                     "', nbHeuresConduite='" + heure_conduite.Value +
                                     "' WHERE code=" + code;

                        MySqlCommand cmd = new MySqlCommand(sql, cnx);
                        cmd.ExecuteNonQuery();




                        MessageBox.Show("Modification effectué avec succès", "Succès", MessageBoxButtons.OK,
                            MessageBoxIcon.Information);

                        // nettoyage des champs
                        update_student_combo.SelectedIndex = 0;
                        nom.Clear();
                        prenom.Clear();
                        rue.Clear();
                        ville.Clear();
                        code_postal.Clear();
                        heure_conduite.Value = 0;
                        naissance.Value = DateTime.Today.AddYears(-15);
                        inscription.Value = DateTime.Today;
                        update_student_combo.Visible = false;
                        label_select_student.Visible = false;

                        // on retourne au mode ajout
                        add_student_radio.Checked = true;
                        add_student_radio_Click(sender, e);

                    }
                    catch (Exception exception)
                    {
                        MessageBox.Show($"Une erreur est survenue : {exception.Message}", "Erreur",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error);
                        Console.WriteLine(exception);
                    }

                }
            }
            else
            {
                try
                {
                    DataRowView row = (DataRowView)update_student_combo.SelectedItem;
                    int code = Convert.ToInt32(row["code"]);

                    string deleteSql = "DELETE FROM eleve WHERE code = @code";
                    using (MySqlCommand cmdInsert = new MySqlCommand(deleteSql, cnx))
                    {
                        cmdInsert.Parameters.AddWithValue("@code", code);
                        // execute sans resultat (select), mais retourne le nombre de ligne affecté
                        int rowsAffected = cmdInsert.ExecuteNonQuery();


                        if (rowsAffected == 0)
                        {
                            MessageBox.Show("Échec de l'insertion, aucune ligne ajoutée.", "Erreur",
                                MessageBoxButtons.OK, MessageBoxIcon.Error);
                            return;
                        }
                    }



                }
                catch (Exception exception)
                {
                    MessageBox.Show($"Une erreur est survenue : {exception.Message}", "Erreur",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error);
                    Console.WriteLine(exception);
                }
            }
        }

        /*
         * Verification du champ lorsque l'on quitte le champ, si il ne rempli pas les conditions, une messagebox s'affiche pour prévenir l'utilisateur
         */

        private void nom_Validated(object sender, EventArgs e)
        {
            if (string.IsNullOrEmpty(nom.Text))
            {
                nom_verif = false;
                nom.BackColor = Color.Red;
                nom.Text = "Erreur de saisi";
                MessageBox.Show("Il faut inscrire un nom", "Attention",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            else
            {
                nom.BackColor = Color.White;
                nom_verif = true;
            }
        }



        private void prenom_Validated(object sender, EventArgs e)
        {
            if (string.IsNullOrEmpty(prenom.Text))
            {
                prenom_verif = false;
                prenom.BackColor = Color.Red;
                prenom.Text = "Erreur de saisi";
                MessageBox.Show("Il faut inscrire un prenom", "Attention",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);

            }
            else
            {
                prenom.BackColor = Color.White;
                prenom_verif = true;
            }
        }

        private void rue_Validated(object sender, EventArgs e)
        {
            if (string.IsNullOrEmpty(rue.Text))
            {
                rue_verif = false;
                rue.BackColor = Color.Red;
                rue.Text = "Erreur de saisi";
                MessageBox.Show("Il faut inscrire une rue", "Attention",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            else
            {
                rue.BackColor = Color.White;
                rue_verif = true;
            }
        }

        private void ville_Validated(object sender, EventArgs e)
        {
            if (string.IsNullOrEmpty(ville.Text))
            {
                ville_verif = false;
                ville.BackColor = Color.Red;
                ville.Text = "Erreur de saisi";
                MessageBox.Show("Il faut inscrire une ville", "Attention",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            else
            {
                ville.BackColor = Color.White;
                ville_verif = true;
            }

        }

        private void code_postal_Validated(object sender, EventArgs e)
        {
            if (!code_postal.MaskCompleted)
            {
                code_postal_verif = false;
                code_postal.BackColor = Color.Red;
                MessageBox.Show("Il faut inscrire un code postale", "Attention",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            else
            {
                code_postal.BackColor = Color.White;
                code_postal_verif = true;
            }
        }


        /*
         * enelve le messe d'erreur et le fond
         */
        private void nom_Enter(object sender, EventArgs e)
        {
            if (!nom_verif)
            {
                nom.Text = "";
            }

            nom.BackColor = Color.White;
        }

        private void prenom_Enter(object sender, EventArgs e)
        {
            if (!prenom_verif)
            {
                prenom.Text = "";
            }

            prenom.BackColor = Color.White;
        }

        private void rue_Enter(object sender, EventArgs e)
        {
            if (!rue_verif)
            {
                rue.Text = "";
            }

            rue.BackColor = Color.White;
        }

        private void ville_Enter(object sender, EventArgs e)
        {
            if (!ville_verif)
            {
                ville.Text = "";
            }

            ville.BackColor = Color.White;
        }

        private void code_postal_Enter(object sender, EventArgs e)
        {
            if (!code_postal_verif)
            {
                code_postal.Text = "";
            }

            code_postal.BackColor = Color.White;
        }




        private void update_student_combo_SelectedIndexChanged(object sender, EventArgs e)
        {

            if (update_student_combo.SelectedItem == null) return;
            DataRowView row = (DataRowView)update_student_combo.SelectedItem;
            if (row["code"] == DBNull.Value) return;
            int code = Convert.ToInt32(row["code"]);

            try
            {
                string sql = "SELECT * FROM eleve WHERE code = "+ code;
                MySqlCommand com = new MySqlCommand(sql, cnx);
                MySqlDataReader dr = com.ExecuteReader();

                if (dr.Read())
                {
                    naissance_value = Convert.ToDateTime(dr["dateNaissance"]);
                    inscription_value = Convert.ToDateTime(dr["dateInscription"]);
                    nom.Text = dr["nom"].ToString();

                    prenom.Text = dr["prenom"].ToString();
                    naissance.Value = Convert.ToDateTime(dr["dateNaissance"]);
                    inscription.Value = Convert.ToDateTime(dr["dateInscription"]);
                    rue.Text = dr["adresseRue"].ToString();
                    ville.Text = dr["ville"].ToString();
                    code_postal.Text = dr["codePostal"].ToString();
                    heure_conduite.Value = Convert.ToDecimal(dr["nbHeuresConduite"]);
                    dr.Close();
                }



                nom_verif = true;
                prenom_verif = true;
                rue_verif = true;
                ville_verif = true;
                code_postal_verif = true;

                dr.Close();
            }
            catch (Exception exception)
            {
                Console.WriteLine(exception);
                throw;
            }


        }

        private void naissance_ValueChanged(object sender, EventArgs e)
        {
            if (delete)
            {
                naissance.Value = naissance_value;
            }

        }

        private void inscription_ValueChanged(object sender, EventArgs e)
        {
            if (delete)
            {
                inscription.Value = inscription_value;
            }

        }

        private void Add_student_FormClosing(object sender, FormClosingEventArgs e)
        {
            (new Form1()).Show();
            this.Hide();
        }
    }

}