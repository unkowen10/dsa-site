#include <iostream>
using namespace std;

class Node {
public:
    int info;
    Node *Next;
    int ctr;

    Node (int val) : info(val) , Next(nullptr) , ctr(1) {}

};

class linkedlist {
    Node *Head,*Tail;

    void displayDescending (Node *curr) {
        if (curr == nullptr) return;

        displayDescending(curr->Next);

        for (int i = 0; i < curr->ctr; i++) cout << curr->info << " ";
    }

public:

    linkedlist () : Head(nullptr) , Tail(nullptr) {}

    void addInOrder (int val) {

        for (Node *curr = Head; curr != nullptr; curr = curr->Next) {
            if (curr->info == val) { 
                curr->ctr++; return;
            }
        }

        Node *newNode = new Node{val};

        if (!Head || val < Head->info) {
            newNode->Next = Head;
            Head = newNode;
            if (!Tail) Tail = Head;
            return;
        }

        Node *curr = Head;
        while (curr->Next && curr->Next->info < val) curr = curr->Next;
        
        newNode->Next = curr->Next;
        curr->Next = newNode;
        if (newNode->Next == nullptr) Tail = newNode; 

    }

    void display () {
        for (Node *curr = Head; curr; curr = curr->Next) {
            for (int i = 0; i < curr->ctr; i++) cout << curr->info << " ";
        }
        cout << endl;
    }

    void deleteValue (int val) {
        if (Head == nullptr) return;

        Node *curr = Head, *prev = nullptr;
        while (curr != nullptr && curr->info != val) {
            prev = curr;
            curr = curr->Next;
        }

        if (!curr) { 
            cout << "Not Found!\n";
            return;
        }

        if (curr->ctr > 1) { 
            curr->ctr--; 
            return;
        }

        if (curr == Head) Head = Head->Next;
        else prev->Next = curr->Next;

        if (curr == Tail) Tail = prev;
        delete curr;
    }


    void displayDescending() {
        displayDescending(Head);
        cout << endl;
    }

    int removeMax() {
        if (!Tail) { 
            cout << "EMPTY\n"; 
            return -1;
        }

        int maxVal = Tail->info;
        deleteValue(maxVal); 

        return maxVal;
    }

    void generateFromArray(int arr[], int size) {
        for (int i = 0; i < size; i++) addInOrder(arr[i]);
    }

    void clear() {
        while (Head) {
            Node *temp = Head;
            Head = Head->Next;
            delete temp;
        }
        Tail = nullptr;
    }
};

int main() {
    linkedlist list;
    int myData[] = {10, 5, 8, 5, 10, 12};
    list.generateFromArray(myData, 6);

    cout << "Display: "; list.display();
    cout << "Descending: "; list.displayDescending();

    list.deleteValue(8);
    cout << "After delete 8: "; list.display();

    int maxVal = list.removeMax();
    cout << "Max removed: " << maxVal << "\nAfter removeMax: "; list.display();

    list.clear();
    cout << "List Cleared." << endl;
}